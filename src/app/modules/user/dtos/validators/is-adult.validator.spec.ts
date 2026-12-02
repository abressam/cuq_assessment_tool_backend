import { plainToInstance } from 'class-transformer';
import { IsDateString, Matches, validate } from 'class-validator';
import { IsAdult } from './is-adult.validator';

class AdultTestDto {
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsAdult()
  birthDate: string;
}

function yearsAgo(years: number): string {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date.toISOString().slice(0, 10);
}

describe('IsAdult', () => {
  it('accepts a user who turns 18 today', async () => {
    const dto = plainToInstance(AdultTestDto, {
      birthDate: yearsAgo(18),
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects a user who is not yet 18', async () => {
    const dayAfter18thBirthday = new Date(`${yearsAgo(18)}T00:00:00.000Z`);
    dayAfter18thBirthday.setUTCDate(dayAfter18thBirthday.getUTCDate() + 1);
    const dto = plainToInstance(AdultTestDto, {
      birthDate: dayAfter18thBirthday.toISOString().slice(0, 10),
    });

    const errors = await validate(dto);
    expect(errors[0]?.constraints).toHaveProperty('isAdult');
  });
});
