import { createHash, randomBytes, randomInt } from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize } from 'sequelize';
import { CuqAssessment } from '../../cuq/models/cuq-assessment.model';
import { Chatbot } from '../../models/chatbot.model';
import { Study } from '../../models/study.model';
import { StudyChatbot } from '../../models/study-chatbot.model';
import {
  CHATBOT_EXPERIENCE_LABELS,
  ChatbotExperience,
  getCounterbalanceOrders,
  ParticipantAgeGroup,
} from '../participant.constants';
import { ParticipantSessionResDto } from '../dtos/responses/participant-session-res.dto';
import { ParticipantProgressResDto } from '../dtos/responses/participant-progress-res.dto';
import { PublicStudyResDto } from '../dtos/responses/public-study-res.dto';
import { StartParticipationDto } from '../dtos/requests/start-participation-req.dto';
import { StudyParticipant } from '../models/study-participant.model';
import { PublicStudyServiceInterface } from './public-study.service.interface';

@Injectable()
export class PublicStudyService implements PublicStudyServiceInterface {
  constructor(
    @InjectConnection()
    private readonly sequelize: Sequelize,
    @InjectModel(Study)
    private readonly studyModel: typeof Study,
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
    @InjectModel(StudyChatbot)
    private readonly studyChatbotModel: typeof StudyChatbot,
    @InjectModel(StudyParticipant)
    private readonly participantModel: typeof StudyParticipant,
    @InjectModel(CuqAssessment)
    private readonly assessmentModel: typeof CuqAssessment,
  ) {}

  async getPublicStudy(shareToken: string): Promise<PublicStudyResDto> {
    const study = await this.findStudy(shareToken);
    const studyChatbots = await this.studyChatbotModel.findAll({
      where: { studyId: study.id },
      order: [['chatbotId', 'ASC']],
    });
    const chatbotIds = studyChatbots.map(({ chatbotId }) => chatbotId);
    const chatbots = chatbotIds.length
      ? await this.chatbotModel.findAll({
          where: { id: { [Op.in]: chatbotIds } },
          order: [['id', 'ASC']],
        })
      : [];
    const publicStudy: PublicStudyResDto = {
      title: study.title,
      description: study.description,
      objective: study.objective,
      consentTerm: study.consentTerm,
      designType: study.designType,
      language: study.language,
      collectDemographics: study.collectDemographics,
      chatbots: chatbots.map((chatbot) => ({
        id: chatbot.id,
        name: chatbot.name,
        description: chatbot.description,
        url: chatbot.url,
      })),
    };

    if (study.collectDemographics) {
      publicStudy.demographicOptions = {
        ageGroups: Object.values(ParticipantAgeGroup),
        chatbotExperience: Object.values(ChatbotExperience).map((value) => ({
          value,
          label: CHATBOT_EXPERIENCE_LABELS[study.language][value],
        })),
      };
    }

    return publicStudy;
  }

  async startParticipation(
    shareToken: string,
    body: StartParticipationDto,
  ): Promise<ParticipantSessionResDto> {
    const participantToken = randomBytes(32).toString('hex');
    return this.sequelize.transaction(async (transaction) => {
      const study = await this.studyModel.findOne({
        where: { shareToken },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!study) {
        throw new NotFoundException('Study not found');
      }
      this.validateParticipationData(study, body);

      const chatbotLinks = await this.studyChatbotModel.findAll({
        where: { studyId: study.id },
        order: [['chatbotId', 'ASC']],
        transaction,
      });
      const chatbotIds = chatbotLinks.map(({ chatbotId }) => chatbotId);
      const orders = getCounterbalanceOrders(chatbotIds);
      if (orders.length === 0) {
        throw new BadRequestException('Study has no chatbots assigned');
      }
      const sequenceCounts = await Promise.all(
        orders.map((_, sequenceIndex) =>
          this.participantModel.count({
            where: { studyId: study.id, sequenceIndex },
            transaction,
          }),
        ),
      );
      const minimumCount = Math.min(...sequenceCounts);
      const availableSequenceIndexes = sequenceCounts
        .map((count, index) => (count === minimumCount ? index : -1))
        .filter((index) => index >= 0);
      const sequenceIndex =
        availableSequenceIndexes[randomInt(availableSequenceIndexes.length)];
      const chatbotOrder = orders[sequenceIndex];
      const chatbots = await this.chatbotModel.findAll({
        where: { id: { [Op.in]: chatbotIds } },
        transaction,
      });
      const chatbotById = new Map(
        chatbots.map((chatbot) => [
          chatbot.id,
          {
            id: chatbot.id,
            name: chatbot.name,
            description: chatbot.description,
            url: chatbot.url,
          },
        ]),
      );
      if (chatbotById.size !== chatbotIds.length) {
        throw new BadRequestException(
          'One or more chatbots assigned to this study no longer exist',
        );
      }

      const consentAcceptedAt = new Date();
      await this.participantModel.create(
        {
          studyId: study.id,
          tokenHash: this.hashToken(participantToken),
          sequenceIndex,
          chatbotOrder,
          consentAccepted: true,
          consentTerm: study.consentTerm,
          consentAcceptedAt,
          ageGroup: body.ageGroup ?? null,
          chatbotExperience: body.chatbotExperience ?? null,
        },
        { transaction },
      );

      const orderedChatbots = chatbotOrder.map((chatbotId) => {
        const chatbot = chatbotById.get(chatbotId);
        if (!chatbot) {
          throw new BadRequestException(
            'One or more chatbots assigned to this study no longer exist',
          );
        }
        return chatbot;
      });

      return {
        participantToken,
        studyId: study.id,
        consentAcceptedAt,
        chatbotOrder: orderedChatbots,
      };
    });
  }

  async getParticipation(
    shareToken: string,
    participantToken: string,
  ): Promise<ParticipantProgressResDto> {
    const { study, participant } = await this.findParticipant(
      shareToken,
      participantToken,
    );
    const assessments = await this.assessmentModel.findAll({
      attributes: ['chatbotId'],
      where: { participantId: participant.id },
    });
    const completedIds = new Set(assessments.map(({ chatbotId }) => chatbotId));
    const completedChatbotIds = participant.chatbotOrder.filter((chatbotId) =>
      completedIds.has(chatbotId),
    );
    const chatbots = await this.chatbotModel.findAll({
      where: { id: { [Op.in]: participant.chatbotOrder } },
    });
    const chatbotById = new Map(
      chatbots.map((chatbot) => [
        chatbot.id,
        {
          id: chatbot.id,
          name: chatbot.name,
          description: chatbot.description,
          url: chatbot.url,
        },
      ]),
    );
    const currentChatbotId = participant.chatbotOrder.find(
      (chatbotId) => !completedIds.has(chatbotId),
    );

    return {
      studyId: study.id,
      chatbotOrder: participant.chatbotOrder.map((chatbotId) => {
        const chatbot = chatbotById.get(chatbotId);
        if (!chatbot) {
          throw new BadRequestException(
            'One or more chatbots assigned to this study no longer exist',
          );
        }
        return chatbot;
      }),
      completedChatbotIds,
      currentChatbot:
        currentChatbotId === undefined
          ? null
          : (chatbotById.get(currentChatbotId) ?? null),
      isComplete: currentChatbotId === undefined,
    };
  }

  private async findStudy(shareToken: string): Promise<Study> {
    const study = await this.studyModel.findOne({ where: { shareToken } });
    if (!study) {
      throw new NotFoundException('Study not found');
    }
    return study;
  }

  private validateParticipationData(
    study: Study,
    body: StartParticipationDto,
  ): void {
    if (body.consentAccepted !== true) {
      throw new BadRequestException('Consent must be accepted to participate');
    }

    const hasAgeGroup = body.ageGroup != null;
    const hasExperience = body.chatbotExperience != null;
    if (study.collectDemographics && (!hasAgeGroup || !hasExperience)) {
      throw new BadRequestException(
        'Age group and chatbot experience are required for this study',
      );
    }
    if (!study.collectDemographics && (hasAgeGroup || hasExperience)) {
      throw new BadRequestException(
        'This study does not collect demographic information',
      );
    }
  }

  private async findParticipant(
    shareToken: string,
    participantToken: string,
  ): Promise<{ study: Study; participant: StudyParticipant }> {
    if (!participantToken) {
      throw new UnauthorizedException('Participant token is required');
    }
    const study = await this.findStudy(shareToken);
    const participant = await this.participantModel.findOne({
      where: {
        studyId: study.id,
        tokenHash: this.hashToken(participantToken),
      },
    });
    if (!participant?.consentAccepted || !participant.consentAcceptedAt) {
      throw new UnauthorizedException('Participant session not found');
    }
    return { study, participant };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
