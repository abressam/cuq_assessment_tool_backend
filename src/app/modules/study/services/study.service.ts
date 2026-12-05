import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize } from 'sequelize';
import type { Transaction } from 'sequelize';
import {
  CreateStudyDto,
  isChatbotCountValidForDesign,
} from '../dtos/requests/create-study-req.dto';
import { PutStudyDto } from '../dtos/requests/put-study-req.dto';
import { Chatbot } from '../models/chatbot.model';
import { Study } from '../models/study.model';
import { StudyChatbot } from '../models/study-chatbot.model';
import { StudyParticipant } from '../participants/models/study-participant.model';
import { DeleteStudyResDto } from '../dtos/responses/delete-study-res.dto';
import { GetStudiesResDto } from '../dtos/responses/get-studies-res.dto';
import { GetStudyResDto } from '../dtos/responses/get-study-res.dto';
import { StudyServiceInterface } from './study.service.interface';

@Injectable()
export class StudyService implements StudyServiceInterface {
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
  ) {}

  async getStudies(userId: number): Promise<GetStudiesResDto> {
    const studies = await this.studyModel.findAll({
      where: { userId },
      order: [['id', 'ASC']],
    });
    return {
      studies: await Promise.all(studies.map((study) => this.toDto(study))),
    };
  }

  async getStudy(userId: number, studyId: number): Promise<GetStudyResDto> {
    const study = await this.findOwnedStudy(userId, studyId);
    return { study: await this.toDto(study) };
  }

  async postStudy(
    userId: number,
    body: CreateStudyDto,
  ): Promise<GetStudyResDto> {
    const chatbotIds = body.chatbots.map(({ id }) => id);
    this.validateChatbotCount(body.designType, chatbotIds.length);
    await this.validateChatbotsExist(chatbotIds);

    const studyId = await this.sequelize.transaction(async (transaction) => {
      const study = await this.studyModel.create(
        {
          title: body.title,
          description: body.description,
          objective: body.objective,
          consentTerm: body.consentTerm,
          designType: body.designType,
          language: body.language,
          randomizeItems: body.randomizeItems ?? false,
          collectDemographics: body.collectDemographics ?? false,
          includeSus: body.includeSus ?? false,
          shareToken: randomBytes(32).toString('hex'),
          userId,
        },
        { transaction },
      );
      await this.studyChatbotModel.bulkCreate(
        chatbotIds.map((chatbotId) => ({ studyId: study.id, chatbotId })),
        { transaction },
      );
      return study.id;
    });

    return this.getStudy(userId, studyId);
  }

  async putStudy(
    userId: number,
    studyId: number,
    body: PutStudyDto,
  ): Promise<GetStudyResDto> {
    await this.sequelize.transaction(async (transaction) => {
      const studyResult = await this.studyModel.findOne({
        where: { id: studyId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const study = this.validateOwnedStudy(studyResult);

      const currentLinks = await this.studyChatbotModel.findAll({
        where: { studyId },
        order: [['chatbotId', 'ASC']],
        transaction,
      });
      const currentChatbotIds = currentLinks.map(({ chatbotId }) => chatbotId);
      const requestedChatbotIds = body.chatbots?.map(({ id }) => id);
      const chatbotIds = requestedChatbotIds ?? currentChatbotIds;
      const designType = body.designType ?? study.designType;
      this.validateChatbotCount(designType, chatbotIds.length);

      if (requestedChatbotIds) {
        await this.validateChatbotsExist(requestedChatbotIds, transaction);
      }

      const sortedCurrentChatbotIds = [...currentChatbotIds].sort(
        (a, b) => a - b,
      );
      const sortedRequestedChatbotIds = [...(requestedChatbotIds ?? [])].sort(
        (a, b) => a - b,
      );
      const changedChatbots =
        requestedChatbotIds !== undefined &&
        (requestedChatbotIds.length !== currentChatbotIds.length ||
          sortedRequestedChatbotIds.some(
            (chatbotId, index) => chatbotId !== sortedCurrentChatbotIds[index],
          ));
      const changedSequence =
        changedChatbots || designType !== study.designType;
      if (
        changedSequence &&
        (await this.participantModel.count({
          where: { studyId },
          transaction,
        })) > 0
      ) {
        throw new ConflictException(
          'Chatbot selection and study design cannot change after participation has started',
        );
      }

      const { chatbots: _chatbots, ...studyChanges } = body;
      await study.update(studyChanges, { transaction });
      if (requestedChatbotIds) {
        await this.studyChatbotModel.destroy({
          where: { studyId },
          transaction,
        });
        await this.studyChatbotModel.bulkCreate(
          requestedChatbotIds.map((chatbotId) => ({ studyId, chatbotId })),
          { transaction },
        );
      }
    });

    return this.getStudy(userId, studyId);
  }

  async deleteStudy(
    userId: number,
    studyId: number,
  ): Promise<DeleteStudyResDto> {
    const study = await this.findOwnedStudy(userId, studyId);
    await this.sequelize.transaction(async (transaction) => {
      await this.studyChatbotModel.destroy({
        where: { studyId },
        transaction,
      });
      await study.destroy({ transaction });
    });
    return { statusCode: 200, message: 'Study successfully deleted' };
  }

  private async findOwnedStudy(
    userId: number,
    studyId: number,
  ): Promise<Study> {
    const study = await this.studyModel.findOne({
      where: { id: studyId, userId },
    });
    return this.validateOwnedStudy(study);
  }

  private validateOwnedStudy(study: Study | null): Study {
    if (!study) {
      throw new NotFoundException('Study not found');
    }
    return study;
  }

  private validateChatbotCount(
    designType: Study['designType'],
    chatbotCount: number,
  ): void {
    if (!isChatbotCountValidForDesign(designType, chatbotCount)) {
      throw new BadRequestException(
        'simple studies require one chatbot; comparative studies require two or three',
      );
    }
  }

  private async validateChatbotsExist(
    chatbotIds: number[],
    transaction?: Transaction,
  ): Promise<void> {
    const chatbots = await this.chatbotModel.findAll({
      attributes: ['id'],
      where: { id: { [Op.in]: chatbotIds } },
      ...(transaction ? { transaction } : {}),
    });
    if (chatbots.length !== chatbotIds.length) {
      throw new BadRequestException('One or more chatbots do not exist');
    }
  }

  private async toDto(study: Study) {
    const links = await this.studyChatbotModel.findAll({
      where: { studyId: study.id },
      order: [['chatbotId', 'ASC']],
    });
    const chatbotIds = links.map(({ chatbotId }) => chatbotId);
    const chatbots = chatbotIds.length
      ? await this.chatbotModel.findAll({
          where: { id: { [Op.in]: chatbotIds } },
        })
      : [];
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

    return {
      id: study.id,
      sharePath: `/public/studies/${study.shareToken}`,
      title: study.title,
      description: study.description,
      objective: study.objective,
      consentTerm: study.consentTerm,
      designType: study.designType,
      language: study.language,
      randomizeItems: study.randomizeItems,
      collectDemographics: study.collectDemographics,
      includeSus: study.includeSus,
      chatbots: chatbotIds
        .map((chatbotId) => chatbotById.get(chatbotId))
        .filter((chatbot) => chatbot !== undefined),
    };
  }
}
