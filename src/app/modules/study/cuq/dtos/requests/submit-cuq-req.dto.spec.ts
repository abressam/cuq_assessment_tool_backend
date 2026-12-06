import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CUQ_QUESTIONS } from '../../cuq.constants';
import { SubmitCuqAnswerDto } from './submit-cuq-answer-req.dto';
import { SubmitCuqDto } from './submit-cuq-req.dto';

describe('SubmitCuqDto', () => {
  it('accepts 16 distinct valid answers and transforms nested DTOs', async () => {
    const dto = plainToInstance(SubmitCuqDto, {
      answers: CUQ_QUESTIONS.map(({ id }) => ({
        questionId: id,
        answer: 3,
      })),
    });

    expect(dto.answers[0]).toBeInstanceOf(SubmitCuqAnswerDto);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects duplicate question IDs and scores outside the allowed options', async () => {
    const answers = CUQ_QUESTIONS.map(({ id }) => ({
      questionId: id,
      answer: 3,
    }));
    answers[1].questionId = answers[0].questionId;
    answers[2].answer = 6;

    const errors = await validate(plainToInstance(SubmitCuqDto, { answers }));

    expect(errors[0]?.constraints).toHaveProperty('arrayUnique');
    expect(
      errors[0]?.children
        ?.find((error) => error.property === '2')
        ?.children?.find((error) => error.property === 'answer')?.constraints,
    ).toHaveProperty('isIn');
  });
});
