import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Chatbot } from '../models/chatbot.model';
import { Study } from '../models/study.model';
import { StudyChatbot } from '../models/study-chatbot.model';
import { getCuqQuestions } from '../cuq/cuq.constants';
import { CuqAssessment } from '../cuq/models/cuq-assessment.model';
import { StudyParticipant } from '../participants/models/study-participant.model';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../participants/participant.constants';
import {
  ChatbotStudyResultsDto,
  DemographicCountDto,
  StudyDemographicsSummaryDto,
  StudyResultsResDto,
} from './dtos/responses/study-results-res.dto';
import {
  StudyResultsExportFormat,
  StudyResultsServiceInterface,
} from './study-results.service.interface';

const CONFIDENCE_LEVEL = 95;
const NORMAL_975_QUANTILE = 1.959963984540054;
const STUDENT_T_975 = [
  0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228,
  2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08,
  2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042,
] as const;

interface AssessmentExportRecord {
  participantCode: string;
  chatbotOrder: number[];
  chatbotId: number;
  chatbotName: string;
  score: number;
  answers: Array<{
    questionId: number;
    question: string;
    answer: number;
  }>;
  ageGroup?: string | null;
  chatbotExperience?: string | null;
}

@Injectable()
export class StudyResultsService implements StudyResultsServiceInterface {
  constructor(
    @InjectModel(Study)
    private readonly studyModel: typeof Study,
    @InjectModel(StudyChatbot)
    private readonly studyChatbotModel: typeof StudyChatbot,
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
    @InjectModel(StudyParticipant)
    private readonly participantModel: typeof StudyParticipant,
    @InjectModel(CuqAssessment)
    private readonly assessmentModel: typeof CuqAssessment,
  ) {}

  async getResults(
    userId: number,
    studyId: number,
  ): Promise<StudyResultsResDto> {
    const data = await this.loadStudyData(userId, studyId);
    return this.buildResults(data);
  }

  private buildResults(
    data: Awaited<ReturnType<StudyResultsService['loadStudyData']>>,
  ): StudyResultsResDto {
    const chatbotResults = data.chatbots.map((chatbot) => {
      const assessments = data.assessments.filter(
        (assessment) => assessment.chatbotId === chatbot.id,
      );
      return this.getChatbotResults(
        chatbot.id,
        chatbot.name,
        assessments,
        data.study.language,
      );
    });
    const assessmentIdsByParticipant = new Map<number, Set<number>>();
    for (const assessment of data.assessments) {
      const completedChatbots =
        assessmentIdsByParticipant.get(assessment.participantId) ?? new Set();
      completedChatbots.add(assessment.chatbotId);
      assessmentIdsByParticipant.set(
        assessment.participantId,
        completedChatbots,
      );
    }

    return {
      studyId: data.study.id,
      studyTitle: data.study.title,
      designType: data.study.designType,
      language: data.study.language,
      participantCount: data.participants.length,
      completedParticipantCount: data.participants.filter(
        (participant) =>
          data.chatbots.length > 0 &&
          data.chatbots.every((chatbot) =>
            assessmentIdsByParticipant.get(participant.id)?.has(chatbot.id),
          ),
      ).length,
      demographics: data.study.collectDemographics
        ? this.getDemographicsSummary(data.participants)
        : null,
      chatbots: chatbotResults,
    };
  }

  async exportResults(
    userId: number,
    studyId: number,
    format: StudyResultsExportFormat,
  ): Promise<string> {
    const data = await this.loadStudyData(userId, studyId);
    const results = this.buildResults(data);
    const assessments = this.getExportAssessments(data);
    const exportData = {
      study: {
        id: data.study.id,
        title: data.study.title,
        designType: data.study.designType,
        language: data.study.language,
        collectDemographics: data.study.collectDemographics,
      },
      results,
      assessments,
    };

    return format === 'json'
      ? JSON.stringify(exportData, null, 2)
      : this.toCsv(
          data.study.id,
          data.study.title,
          data.study.collectDemographics,
          assessments,
        );
  }

  private async loadStudyData(userId: number, studyId: number) {
    const study = await this.studyModel.findOne({
      where: { id: studyId, userId },
    });
    if (!study) {
      throw new NotFoundException('Study not found');
    }

    const [links, participants, assessments] = await Promise.all([
      this.studyChatbotModel.findAll({
        where: { studyId },
        order: [['chatbotId', 'ASC']],
      }),
      this.participantModel.findAll({
        where: { studyId, consentAccepted: true },
        attributes: ['id', 'ageGroup', 'chatbotExperience', 'chatbotOrder'],
        order: [['id', 'ASC']],
      }),
      this.assessmentModel.findAll({
        where: { studyId },
        order: [
          ['participantId', 'ASC'],
          ['submittedAt', 'ASC'],
        ],
      }),
    ]);
    const chatbotIds = links.map(({ chatbotId }) => chatbotId);
    const chatbots = chatbotIds.length
      ? await this.chatbotModel.findAll({
          where: { id: { [Op.in]: chatbotIds } },
          order: [['id', 'ASC']],
        })
      : [];
    if (chatbots.length !== chatbotIds.length) {
      throw new NotFoundException(
        'One or more chatbots assigned to this study no longer exist',
      );
    }
    const participantIds = new Set(participants.map(({ id }) => id));

    return {
      study,
      chatbots,
      participants,
      assessments: assessments.filter((assessment) =>
        participantIds.has(assessment.participantId),
      ),
    };
  }

  private getChatbotResults(
    chatbotId: number,
    chatbotName: string,
    assessments: CuqAssessment[],
    language: Study['language'],
  ): ChatbotStudyResultsDto {
    const scores = assessments.map(({ score }) => score);
    const statistics = calculateScoreStatistics(scores);
    const questions = getCuqQuestions(language);
    const questionStatistics = questions.map(({ id, text }) => {
      const answers = assessments.flatMap((assessment) =>
        assessment.answers.filter((answer) => answer.questionId === id),
      );
      const answerValues = answers.map(({ value }) => value);
      const contributions = answerValues.map((value) =>
        id % 2 === 1 ? value - 1 : 5 - value,
      );
      return {
        questionId: id,
        question: text,
        meanAnswer: calculateMean(answerValues),
        meanContribution: calculateMean(contributions),
      };
    });

    return {
      chatbotId,
      chatbotName,
      assessmentCount: scores.length,
      ...statistics,
      scoreDistribution: [...countBy(scores, (score) => score.toFixed(2))]
        .map(([score, count]) => ({ score: Number(score), count }))
        .sort((left, right) => left.score - right.score),
      questionStatistics,
    };
  }

  private getDemographicsSummary(
    participants: StudyParticipant[],
  ): StudyDemographicsSummaryDto {
    return {
      ageGroups: countEnumValues(
        Object.values(ParticipantAgeGroup),
        participants.map(({ ageGroup }) => ageGroup),
      ),
      chatbotExperience: countEnumValues(
        Object.values(ChatbotExperience),
        participants.map(({ chatbotExperience }) => chatbotExperience),
      ),
    };
  }

  private getExportAssessments(
    data: Awaited<ReturnType<StudyResultsService['loadStudyData']>>,
  ) {
    const participantById = new Map(
      data.participants.map((participant, index) => [
        participant.id,
        {
          participantCode: `P${String(index + 1).padStart(4, '0')}`,
          chatbotOrder: participant.chatbotOrder,
          ageGroup: participant.ageGroup,
          chatbotExperience: participant.chatbotExperience,
        },
      ]),
    );
    const chatbotById = new Map(
      data.chatbots.map((chatbot) => [chatbot.id, chatbot.name]),
    );
    const questions = getCuqQuestions(data.study.language);

    return data.assessments.flatMap((assessment): AssessmentExportRecord[] => {
      const participant = participantById.get(assessment.participantId);
      const chatbotName = chatbotById.get(assessment.chatbotId);
      if (!participant || chatbotName === undefined) {
        return [];
      }

      return [
        {
          participantCode: participant.participantCode,
          chatbotOrder: participant.chatbotOrder,
          chatbotId: assessment.chatbotId,
          chatbotName,
          score: assessment.score,
          answers: [...assessment.answers]
            .sort((left, right) => left.questionId - right.questionId)
            .map(({ questionId, value }) => ({
              questionId,
              question: questions[questionId - 1].text,
              answer: value,
            })),
          ...(data.study.collectDemographics
            ? {
                ageGroup: participant.ageGroup,
                chatbotExperience: participant.chatbotExperience,
              }
            : {}),
        },
      ];
    });
  }

  private toCsv(
    studyId: number,
    studyTitle: string,
    collectDemographics: boolean,
    assessments: AssessmentExportRecord[],
  ): string {
    const headers = [
      'study_id',
      'study_title',
      'participant_code',
      'assigned_chatbot_order',
      'chatbot_id',
      'chatbot_name',
      'score',
      ...Array.from({ length: 16 }, (_, index) => `q${index + 1}`),
      ...(collectDemographics ? ['age_group', 'chatbot_experience'] : []),
    ];
    const rows = assessments.map((assessment) => {
      const answers = new Map(
        assessment.answers.map(({ questionId, answer }) => [
          questionId,
          answer,
        ]),
      );
      return [
        studyId,
        studyTitle,
        assessment.participantCode,
        assessment.chatbotOrder.join('>'),
        assessment.chatbotId,
        assessment.chatbotName,
        assessment.score,
        ...Array.from(
          { length: 16 },
          (_, index) => answers.get(index + 1) ?? '',
        ),
        ...(collectDemographics
          ? [assessment.ageGroup ?? '', assessment.chatbotExperience ?? '']
          : []),
      ];
    });

    return [headers, ...rows]
      .map((row) => row.map(csvCell).join(','))
      .join('\r\n');
  }
}

export function calculateScoreStatistics(scores: number[]) {
  const count = scores.length;
  const rawMean =
    count === 0 ? null : scores.reduce((sum, score) => sum + score, 0) / count;
  const meanScore = rawMean === null ? null : roundToTwo(rawMean);
  const sortedScores = [...scores].sort((left, right) => left - right);
  const medianScore =
    count === 0
      ? null
      : roundToTwo(
          count % 2 === 0
            ? (sortedScores[count / 2 - 1] + sortedScores[count / 2]) / 2
            : sortedScores[Math.floor(count / 2)],
        );
  const rawStandardDeviation =
    count < 2 || rawMean === null
      ? null
      : Math.sqrt(
          scores.reduce((sum, score) => sum + (score - rawMean) ** 2, 0) /
            (count - 1),
        );
  const sampleStandardDeviation =
    rawStandardDeviation === null ? null : roundToTwo(rawStandardDeviation);
  const margin =
    count < 2 || rawStandardDeviation === null
      ? null
      : (studentT975Quantile(count - 1) * rawStandardDeviation) /
        Math.sqrt(count);

  return {
    meanScore,
    medianScore,
    sampleStandardDeviation,
    confidenceInterval: {
      confidenceLevel: CONFIDENCE_LEVEL,
      lower:
        rawMean === null || margin === null
          ? null
          : roundToTwo(rawMean - margin),
      upper:
        rawMean === null || margin === null
          ? null
          : roundToTwo(rawMean + margin),
    },
  };
}

function studentT975Quantile(degreesOfFreedom: number): number {
  if (degreesOfFreedom < STUDENT_T_975.length) {
    return STUDENT_T_975[degreesOfFreedom];
  }
  const z = NORMAL_975_QUANTILE;
  const inverseDf = 1 / degreesOfFreedom;
  return (
    z +
    ((z ** 3 + z) * inverseDf) / 4 +
    ((5 * z ** 5 + 16 * z ** 3 + 3 * z) * inverseDf ** 2) / 96 +
    ((3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) * inverseDf ** 3) / 384
  );
}

function calculateMean(values: number[]): number | null {
  return values.length === 0
    ? null
    : roundToTwo(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function roundToTwo(value: number): number {
  return Number(value.toFixed(2));
}

function countBy<T>(values: T[], keyFor: (value: T) => string) {
  const counts = new Map<string, number>();
  for (const value of values) {
    const key = keyFor(value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function countEnumValues(
  options: string[],
  values: Array<string | null>,
): DemographicCountDto[] {
  return options.map((value) => ({
    value,
    count: values.filter((entry) => entry === value).length,
  }));
}

function csvCell(value: string | number): string {
  const text = String(value);
  const spreadsheetSafe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${spreadsheetSafe.replace(/"/g, '""')}"`;
}
