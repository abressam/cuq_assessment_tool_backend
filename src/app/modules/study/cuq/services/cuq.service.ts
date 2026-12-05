import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Chatbot } from '../../models/chatbot.model';
import { Study } from '../../models/study.model';
import { StudyChatbot } from '../../models/study-chatbot.model';
import {
  CUQ_ANSWER_OPTIONS,
  CUQ_QUESTIONS,
  calculateCuqScore,
  randomizeCuqQuestions,
} from '../cuq.constants';
import { CuqQuestionnaireResDto } from '../dtos/cuq-questionnaire-res.dto';
import { CuqResultResDto } from '../dtos/cuq-result-res.dto';
import { SubmitCuqDto } from '../dtos/submit-cuq.dto';
import { CuqAssessment } from '../models/cuq-assessment.model';

@Injectable()
export class CuqService {
  constructor(
    @InjectModel(Study)
    private readonly studyModel: typeof Study,
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
    @InjectModel(StudyChatbot)
    private readonly studyChatbotModel: typeof StudyChatbot,
    @InjectModel(CuqAssessment)
    private readonly assessmentModel: typeof CuqAssessment,
  ) {}

  async getQuestionnaire(
    studyId: number,
    chatbotId: number,
  ): Promise<CuqQuestionnaireResDto> {
    const { study, chatbot } = await this.validateStudyChatbot(
      studyId,
      chatbotId,
    );
    const orderedQuestions = study.randomizeItems
      ? randomizeCuqQuestions(CUQ_QUESTIONS)
      : [...CUQ_QUESTIONS];

    return {
      studyId,
      chatbot: this.toChatbotDto(chatbot),
      questions: orderedQuestions.map((question) => ({
        ...question,
        options: [...CUQ_ANSWER_OPTIONS],
      })),
    };
  }

  async submitAssessment(
    studyId: number,
    chatbotId: number,
    body: SubmitCuqDto,
  ): Promise<CuqResultResDto> {
    await this.validateStudyChatbot(studyId, chatbotId);
    this.validateQuestionIds(body.answers);
    const answers = body.answers.map(({ questionId, answer }) => ({
      questionId,
      value: answer,
    }));
    const score = calculateCuqScore(answers);
    const assessment = await this.assessmentModel.create({
      studyId,
      chatbotId,
      answers,
      positiveScore: score.positiveScore,
      negativeScore: score.negativeScore,
      points: score.points,
      score: score.score,
      submittedAt: new Date(),
    });

    return {
      assessmentId: assessment.id,
      studyId,
      chatbotId,
      ...score,
      answers: answers
        .sort((left, right) => left.questionId - right.questionId)
        .map(({ questionId, value }) => ({
          questionId,
          question: CUQ_QUESTIONS[questionId - 1].text,
          answer: value,
          answerLabel: CUQ_ANSWER_OPTIONS[value - 1].label,
        })),
      submittedAt: assessment.submittedAt,
    };
  }

  private async validateStudyChatbot(
    studyId: number,
    chatbotId: number,
  ): Promise<{ study: Study; chatbot: Chatbot }> {
    const study = await this.studyModel.findByPk(studyId);
    if (!study) {
      throw new NotFoundException('Study not found');
    }

    const link = await this.studyChatbotModel.findOne({
      where: { studyId, chatbotId },
    });
    if (!link) {
      throw new NotFoundException('Chatbot is not part of this study');
    }

    const chatbot = await this.chatbotModel.findByPk(chatbotId);
    if (!chatbot) {
      throw new NotFoundException('Chatbot not found');
    }
    return { study, chatbot };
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
    };
  }
}
