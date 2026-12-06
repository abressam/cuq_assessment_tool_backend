import { ApiProperty } from '@nestjs/swagger';
import type {
  StudyDesignType,
  StudyLanguage,
} from '../../../dtos/requests/create-study-req.dto';

export class ScoreConfidenceIntervalDto {
  @ApiProperty({ example: 95 })
  confidenceLevel: number;

  @ApiProperty({ nullable: true })
  lower: number | null;

  @ApiProperty({ nullable: true })
  upper: number | null;
}

export class CuqQuestionStatisticsDto {
  @ApiProperty()
  questionId: number;

  @ApiProperty()
  question: string;

  @ApiProperty({ nullable: true })
  meanAnswer: number | null;

  @ApiProperty({
    nullable: true,
    description:
      'Mean reverse-coded contribution to the CUQ score, from 0 to 4',
  })
  meanContribution: number | null;
}

export class ChatbotStudyResultsDto {
  @ApiProperty()
  chatbotId: number;

  @ApiProperty()
  chatbotName: string;

  @ApiProperty()
  assessmentCount: number;

  @ApiProperty({ nullable: true })
  meanScore: number | null;

  @ApiProperty({ nullable: true })
  medianScore: number | null;

  @ApiProperty({ nullable: true })
  sampleStandardDeviation: number | null;

  @ApiProperty({ type: ScoreConfidenceIntervalDto })
  confidenceInterval: ScoreConfidenceIntervalDto;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: { score: { type: 'number' }, count: { type: 'number' } },
    },
  })
  scoreDistribution: Array<{ score: number; count: number }>;

  @ApiProperty({ type: [CuqQuestionStatisticsDto] })
  questionStatistics: CuqQuestionStatisticsDto[];
}

export class DemographicCountDto {
  @ApiProperty()
  value: string;

  @ApiProperty()
  count: number;
}

export class StudyDemographicsSummaryDto {
  @ApiProperty({ type: [DemographicCountDto] })
  ageGroups: DemographicCountDto[];

  @ApiProperty({ type: [DemographicCountDto] })
  chatbotExperience: DemographicCountDto[];
}

export class StudyResultsResDto {
  @ApiProperty()
  studyId: number;

  @ApiProperty()
  studyTitle: string;

  @ApiProperty({ enum: ['simple', 'comparative'] })
  designType: StudyDesignType;

  @ApiProperty({ enum: ['EN', 'PT-BR'] })
  language: StudyLanguage;

  @ApiProperty()
  participantCount: number;

  @ApiProperty()
  completedParticipantCount: number;

  @ApiProperty({ nullable: true, type: StudyDemographicsSummaryDto })
  demographics: StudyDemographicsSummaryDto | null;

  @ApiProperty({ type: [ChatbotStudyResultsDto] })
  chatbots: ChatbotStudyResultsDto[];
}
