import { NotFoundException } from '@nestjs/common';
import { Chatbot } from '../models/chatbot.model';
import { Study } from '../models/study.model';
import { StudyChatbot } from '../models/study-chatbot.model';
import { CuqAssessment } from '../cuq/models/cuq-assessment.model';
import { StudyParticipant } from '../participants/models/study-participant.model';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../participants/participant.constants';
import {
  calculateScoreStatistics,
  StudyResultsService,
} from './study-results.service';

function createService() {
  const models = {
    study: { findOne: jest.fn() },
    studyChatbot: { findAll: jest.fn() },
    chatbot: { findAll: jest.fn() },
    participant: { findAll: jest.fn() },
    assessment: { findAll: jest.fn() },
  };
  const service = new StudyResultsService(
    models.study as unknown as typeof Study,
    models.studyChatbot as unknown as typeof StudyChatbot,
    models.chatbot as unknown as typeof Chatbot,
    models.participant as unknown as typeof StudyParticipant,
    models.assessment as unknown as typeof CuqAssessment,
  );
  models.study.findOne.mockResolvedValue({
    id: 7,
    title: 'Comparative study',
    designType: 'comparative',
    language: 'EN',
    collectDemographics: true,
  });
  models.studyChatbot.findAll.mockResolvedValue([
    { chatbotId: 10 },
    { chatbotId: 20 },
  ]);
  models.chatbot.findAll.mockResolvedValue([
    { id: 10, name: 'Bot A' },
    { id: 20, name: '=Unsafe name' },
  ]);
  models.participant.findAll.mockResolvedValue([
    {
      id: 1,
      chatbotOrder: [10, 20],
      ageGroup: Object.values(ParticipantAgeGroup)[0],
      chatbotExperience: Object.values(ChatbotExperience)[0],
    },
    {
      id: 2,
      chatbotOrder: [20, 10],
      ageGroup: null,
      chatbotExperience: null,
    },
  ]);
  const answers = Array.from({ length: 16 }, (_, index) => ({
    questionId: index + 1,
    value: 3 as const,
  }));
  models.assessment.findAll.mockResolvedValue([
    { participantId: 1, chatbotId: 10, answers, score: 50 },
    { participantId: 2, chatbotId: 10, answers, score: 80 },
    { participantId: 1, chatbotId: 20, answers, score: 42 },
  ]);
  return { service, models };
}

describe('StudyResultsService', () => {
  it('calculates descriptive statistics and a 95% Student t interval', () => {
    expect(calculateScoreStatistics([])).toMatchObject({
      meanScore: null,
      medianScore: null,
      sampleStandardDeviation: null,
      confidenceInterval: { confidenceLevel: 95, lower: null, upper: null },
    });
    expect(calculateScoreStatistics([64]).confidenceInterval).toEqual({
      confidenceLevel: 95,
      lower: null,
      upper: null,
    });

    const statistics = calculateScoreStatistics([50, 80]);
    expect(statistics.meanScore).toBe(65);
    expect(statistics.medianScore).toBe(65);
    expect(statistics.confidenceInterval.lower).toBeLessThan(65);
    expect(statistics.confidenceInterval.upper).toBeGreaterThan(65);
  });

  it('returns chart-ready per-chatbot and demographic aggregates', async () => {
    const { service } = createService();
    const results = await service.getResults(3, 7);

    expect(results).toMatchObject({
      participantCount: 2,
      completedParticipantCount: 1,
      chatbots: [
        {
          chatbotId: 10,
          assessmentCount: 2,
          meanScore: 65,
          medianScore: 65,
          scoreDistribution: [
            { score: 50, count: 1 },
            { score: 80, count: 1 },
          ],
        },
        {
          chatbotId: 20,
          assessmentCount: 1,
          meanScore: 42,
          confidenceInterval: {
            confidenceLevel: 95,
            lower: null,
            upper: null,
          },
        },
      ],
    });
    expect(results.chatbots[0].questionStatistics[0]).toMatchObject({
      questionId: 1,
      meanAnswer: 3,
      meanContribution: 2,
    });
    expect(results.demographics?.ageGroups).toContainEqual({
      value: Object.values(ParticipantAgeGroup)[0],
      count: 1,
    });
  });

  it('exports anonymized participant-level results as JSON and safe CSV', async () => {
    const { service } = createService();
    const json = JSON.parse(await service.exportResults(3, 7, 'json'));
    const csv = await service.exportResults(3, 7, 'csv');

    expect(json.assessments[0].participantCode).toBe('P0001');
    expect(json.assessments[0].chatbotOrder).toEqual([10, 20]);
    expect(json.assessments[0].answers).toHaveLength(16);
    expect(json.assessments[0]).not.toHaveProperty('tokenHash');
    expect(json.assessments[0]).not.toHaveProperty('consentTerm');
    expect(csv).toContain('"participant_code"');
    expect(csv).toContain('"\u0027=Unsafe name"');
    expect(csv.split('\r\n')[0]).toContain('"age_group"');
  });

  it('does not expose results for another owner or a missing study', async () => {
    const { service, models } = createService();
    models.study.findOne.mockResolvedValue(null);

    await expect(service.getResults(999, 7)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(models.studyChatbot.findAll).not.toHaveBeenCalled();
  });
});
