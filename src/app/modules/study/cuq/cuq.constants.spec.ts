import {
  calculateCuqScore,
  CUQ_ANSWER_OPTIONS,
  CUQ_QUESTIONS,
} from './cuq.constants';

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

  it('calculates the maximum score when positive items are agreed with and negative ones are disagreed with', () => {
    const answers = CUQ_QUESTIONS.map(({ id }) => ({
      questionId: id,
      value: id % 2 === 1 ? 5 : 1,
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
      value: id % 2 === 1 ? 1 : 5,
    }));

    expect(calculateCuqScore(answers)).toEqual({
      positiveScore: 8,
      negativeScore: 40,
      points: 0,
      score: 0,
    });
  });
});
