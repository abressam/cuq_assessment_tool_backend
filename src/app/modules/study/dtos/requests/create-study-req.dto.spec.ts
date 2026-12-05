import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateStudyDto,
  StudyDesignType,
  StudyLanguage,
} from './create-study-req.dto';
import { StudyChatbotDto } from './study-chatbot-req.dto';

function createStudy(
  designType: StudyDesignType,
  chatbotCount: number,
): CreateStudyDto {
  return plainToInstance(CreateStudyDto, {
    title: 'Study',
    description: 'Study description',
    objective: 'Study objective',
    consentTerm: 'Consent',
    designType,
    language: StudyLanguage.EN,
    chatbots: Array.from({ length: chatbotCount }, (_, index) => ({
      id: index + 1,
    })),
  });
}

describe('CreateStudyDto', () => {
  it('transforms nested chatbot payloads and accepts one chatbot for simple studies', async () => {
    const dto = createStudy(StudyDesignType.SIMPLE, 1);

    expect(dto.chatbots[0]).toBeInstanceOf(StudyChatbotDto);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('accepts two or three chatbots for comparative studies', async () => {
    await expect(
      validate(createStudy(StudyDesignType.COMPARATIVE, 3)),
    ).resolves.toHaveLength(0);
  });

  it('rejects chatbot counts that do not match the design type', async () => {
    const errors = await validate(createStudy(StudyDesignType.COMPARATIVE, 1));

    expect(errors[0]?.constraints).toHaveProperty(
      'chatbotCountMatchesDesignType',
    );
  });

  it('validates required fields on nested chatbots', async () => {
    const dto = createStudy(StudyDesignType.SIMPLE, 1);
    dto.chatbots[0].id = 0;

    const errors = await validate(dto);
    expect(errors[0]?.children?.[0]?.children?.[0]?.constraints).toHaveProperty(
      'min',
    );
  });
});
