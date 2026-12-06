import {
  calculateCuqScore,
  CUQ_ANSWER_OPTIONS,
  CUQ_QUESTIONS,
  getCuqAnswerOptions,
  getCuqQuestions,
} from './cuq.constants';
import { getCounterbalanceOrders } from '../participants/participant.constants';

describe('CUQ questionnaire', () => {
  it('exposes the 16 questions and five response options', () => {
    expect(CUQ_QUESTIONS).toHaveLength(16);
    expect(CUQ_QUESTIONS.map(({ id }) => id)).toEqual(
      Array.from({ length: 16 }, (_, index) => index + 1),
    );
    expect(CUQ_ANSWER_OPTIONS.map(({ value }) => value)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it('returns Portuguese questions and response labels for PT-BR studies', () => {
    expect(getCuqQuestions('PT-BR')).toHaveLength(16);
    expect(getCuqQuestions('PT-BR')[0].text).toBe(
      'A personalidade do chatbot era realista e envolvente.',
    );
    expect(getCuqAnswerOptions('PT-BR').map(({ label }) => label)).toEqual([
      'Discordo totalmente',
      'Discordo',
      'Neutro',
      'Concordo',
      'Concordo totalmente',
    ]);
  });

  it('creates all possible counterbalanced orders for two or three chatbots', () => {
    expect(getCounterbalanceOrders([10, 20])).toEqual([
      [10, 20],
      [20, 10],
    ]);
    expect(getCounterbalanceOrders([1, 2, 3])).toHaveLength(6);
  });

  it('calculates the maximum score when positive items are agreed with and negative ones are disagreed with', () => {
    const answers = CUQ_QUESTIONS.map(({ id }) => ({
      questionId: id,
      value:
        id % 2 === 1
          ? CUQ_ANSWER_OPTIONS[4].value
          : CUQ_ANSWER_OPTIONS[0].value,
    }));

    expect(calculateCuqScore(answers)).toEqual({
      positiveScore: 40,
      negativeScore: 8,
      points: 64,
      score: 100,
    });
  });

  it('calculates the minimum score when positive items are disagreed with and negative ones are agreed with', () => {
    const answers = CUQ_QUESTIONS.map(({ id }) => ({
      questionId: id,
      value:
        id % 2 === 1
          ? CUQ_ANSWER_OPTIONS[0].value
          : CUQ_ANSWER_OPTIONS[4].value,
    }));

    expect(calculateCuqScore(answers)).toEqual({
      positiveScore: 8,
      negativeScore: 40,
      points: 0,
      score: 0,
    });
  });
});
