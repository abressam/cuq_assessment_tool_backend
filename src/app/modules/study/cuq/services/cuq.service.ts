import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { createHash } from 'crypto';
import { Sequelize } from 'sequelize';
import type { Transaction } from 'sequelize';
import { Chatbot } from '../../models/chatbot.model';
import { Study } from '../../models/study.model';
import { StudyChatbot } from '../../models/study-chatbot.model';
import { StudyParticipant } from '../../participants/models/study-participant.model';
import {
  CUQ_QUESTIONS,
  calculateCuqScore,
  getCuqAnswerOptions,
  getCuqQuestions,
  randomizeCuqQuestions,
} from '../cuq.constants';
import { CuqQuestionnaireResDto } from '../dtos/responses/cuq-questionnaire-res.dto';
import { CuqResultResDto } from '../dtos/responses/cuq-result-res.dto';
import { SubmitCuqDto } from '../dtos/requests/submit-cuq-req.dto';
import { CuqAssessment } from '../models/cuq-assessment.model';
import { CuqServiceInterface } from './cuq.service.interface';

@Injectable()
export class CuqService implements CuqServiceInterface {
  constructor(
    @InjectConnection()
    private readonly sequelize: Sequelize,
    @InjectModel(Study)
    private readonly studyModel: typeof Study,
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
    @InjectModel(StudyChatbot)
    private readonly studyChatbotModel: typeof StudyChatbot,
    @InjectModel(CuqAssessment)
    private readonly assessmentModel: typeof CuqAssessment,
    @InjectModel(StudyParticipant)
    private readonly participantModel: typeof StudyParticipant,
  ) {}

  async getQuestionnaire(
    shareToken: string,
    chatbotId: number,
    participantToken: string,
  ): Promise<CuqQuestionnaireResDto> {
    const { study, chatbot } = await this.validateParticipantAccess(
      shareToken,
      chatbotId,
      participantToken,
    );
    const questions = getCuqQuestions(study.language);
    const orderedQuestions = study.randomizeItems
      ? randomizeCuqQuestions(questions)
      : questions;

    return {
      studyId: study.id,
      chatbot: this.toChatbotDto(chatbot),
      questions: orderedQuestions.map((question) => ({
        ...question,
        options: getCuqAnswerOptions(study.language),
      })),
    };
  }

  async submitAssessment(
    shareToken: string,
    chatbotId: number,
    participantToken: string,
    body: SubmitCuqDto,
  ): Promise<CuqResultResDto> {
    return this.sequelize.transaction(async (transaction) => {
      const { study, participant, completedCount } =
        await this.validateParticipantAccess(
          shareToken,
          chatbotId,
          participantToken,
          transaction,
        );
      this.validateQuestionIds(body.answers);
      const answers = body.answers.map(({ questionId, answer }) => ({
        questionId,
        value: answer,
      }));
      const score = calculateCuqScore(answers);
      const submittedAt = new Date();
      const assessment = await this.assessmentModel.create(
        {
          studyId: study.id,
          chatbotId,
          participantId: participant.id,
          answers,
          positiveScore: score.positiveScore,
          negativeScore: score.negativeScore,
          points: score.points,
          score: score.score,
          submittedAt,
        },
        { transaction },
      );
      const nextChatbotId = participant.chatbotOrder[completedCount + 1];
      const nextChatbot = nextChatbotId
        ? await this.chatbotModel.findByPk(nextChatbotId, { transaction })
        : null;

      return {
        assessmentId: assessment.id,
        studyId: study.id,
        chatbotId,
        ...score,
        answers: answers
          .sort((left, right) => left.questionId - right.questionId)
          .map(({ questionId, value }) => ({
            questionId,
            question: getCuqQuestions(study.language)[questionId - 1].text,
            answer: value,
            answerLabel: getCuqAnswerOptions(study.language)[value - 1].label,
          })),
        submittedAt,
        isComplete: nextChatbotId === undefined,
        nextChatbot: nextChatbot ? this.toChatbotDto(nextChatbot) : null,
      };
    });
  }

  private async validateParticipantAccess(
    shareToken: string,
    chatbotId: number,
    participantToken: string,
    transaction?: Transaction,
  ): Promise<{
    study: Study;
    chatbot: Chatbot;
    participant: StudyParticipant;
    completedCount: number;
  }> {
    if (!participantToken) {
      throw new UnauthorizedException(
        'A valid participant session with accepted consent is required',
      );
    }

    const study = await this.studyModel.findOne({
      where: { shareToken },
      ...(transaction ? { transaction } : {}),
    });
    if (!study) {
      throw new NotFoundException('Study not found');
    }

    const participant = await this.participantModel.findOne({
      where: {
        studyId: study.id,
        tokenHash: createHash('sha256').update(participantToken).digest('hex'),
      },
      ...(transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {}),
    });
    if (!participant?.consentAccepted || !participant.consentAcceptedAt) {
      throw new UnauthorizedException(
        'A valid participant session with accepted consent is required',
      );
    }

    const completedCount = await this.assessmentModel.count({
      where: { participantId: participant.id },
      ...(transaction ? { transaction } : {}),
    });
    const nextChatbotId = participant.chatbotOrder[completedCount];
    if (nextChatbotId === undefined) {
      throw new ConflictException(
        'Participant has completed the CUQ for every chatbot in this study',
      );
    }
    if (chatbotId !== nextChatbotId) {
      throw new ConflictException(
        'Chatbots must be evaluated in the assigned counterbalanced order',
      );
    }

    const link = await this.studyChatbotModel.findOne({
      where: { studyId: study.id, chatbotId },
      ...(transaction ? { transaction } : {}),
    });
    if (!link) {
      throw new NotFoundException('Chatbot is not part of this study');
    }

    const chatbot = await this.chatbotModel.findByPk(chatbotId, {
      ...(transaction ? { transaction } : {}),
    });
    if (!chatbot) {
      throw new NotFoundException('Chatbot not found');
    }
    return { study, chatbot, participant, completedCount };
  }

  private validateQuestionIds(answers: SubmitCuqDto['answers']): void {
    const questionIds = new Set(answers.map(({ questionId }) => questionId));
    if (
      answers.length !== CUQ_QUESTIONS.length ||
      questionIds.size !== CUQ_QUESTIONS.length ||
      CUQ_QUESTIONS.some(({ id }) => !questionIds.has(id))
    ) {
      throw new BadRequestException(
        'Each of the 16 CUQ questions must be answered exactly once',
      );
    }
  }

  private toChatbotDto(chatbot: Chatbot) {
    return {
      id: chatbot.id,
      name: chatbot.name,
      description: chatbot.description,
      url: chatbot.url,
    };
  }
}
