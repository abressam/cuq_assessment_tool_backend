import { BadRequestException } from '@nestjs/common';
import { Sequelize } from 'sequelize';
import { Chatbot } from '../../models/chatbot.model';
import { Study } from '../../models/study.model';
import { StudyChatbot } from '../../models/study-chatbot.model';
import { CuqAssessment } from '../../cuq/models/cuq-assessment.model';
import { StudyParticipant } from '../models/study-participant.model';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../participant.constants';
import { PublicStudyService } from './public-study.service';

describe('PublicStudyService.startParticipation', () => {
  const study = {
    id: 8,
    collectDemographics: true,
    consentTerm: 'Consent wording',
    language: 'EN',
  };
  const studyModel = {
    findOne: jest.fn().mockResolvedValue(study),
  } as unknown as typeof Study;
  const chatbotModel = {
    findAll: jest.fn().mockResolvedValue([
      { id: 15, name: 'Chatbot A', description: 'First', url: 'https://a.test' },
      { id: 25, name: 'Chatbot B', description: 'Second', url: 'https://b.test' },
    ]),
  } as unknown as typeof Chatbot;
  const studyChatbotModel = {
    findAll: jest.fn().mockResolvedValue([
      { chatbotId: 15 },
      { chatbotId: 25 },
    ]),
  } as unknown as typeof StudyChatbot;
  const participantModel = {
    create: jest.fn().mockResolvedValue({}),
    count: jest.fn().mockResolvedValue(0),
  } as unknown as typeof StudyParticipant;
  const transactionState = { LOCK: { UPDATE: 'UPDATE' } };
  const sequelize = {
    transaction: jest.fn(
      (callback: (transaction: typeof transactionState) => unknown) =>
        callback(transactionState),
    ),
  } as unknown as Sequelize;
  const service = new PublicStudyService(
    sequelize,
    studyModel,
    chatbotModel,
    studyChatbotModel,
    participantModel,
    {} as unknown as typeof CuqAssessment,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    studyModel.findOne = jest.fn().mockResolvedValue(study);
    chatbotModel.findAll = jest.fn().mockResolvedValue([
      { id: 15, name: 'Chatbot A', description: 'First', url: 'https://a.test' },
      { id: 25, name: 'Chatbot B', description: 'Second', url: 'https://b.test' },
    ]);
    studyChatbotModel.findAll = jest.fn().mockResolvedValue([
      { chatbotId: 15 },
      { chatbotId: 25 },
    ]);
    participantModel.create = jest.fn().mockResolvedValue({});
    participantModel.count = jest.fn().mockResolvedValue(0);
  });

  it('does not create a participant when consent was not accepted', async () => {
    await expect(
      service.startParticipation('share-token', {
        consentAccepted: false as never,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(participantModel.create).not.toHaveBeenCalled();
  });

  it('requires both demographic answers when collection is enabled', async () => {
    await expect(
      service.startParticipation('share-token', {
        consentAccepted: true,
        ageGroup: ParticipantAgeGroup.AGE_18_24,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(participantModel.create).not.toHaveBeenCalled();
  });

  it('stores accepted consent and demographics while returning an anonymous token', async () => {
    const result = await service.startParticipation('share-token', {
      consentAccepted: true,
      ageGroup: ParticipantAgeGroup.AGE_25_34,
      chatbotExperience: ChatbotExperience.OCCASIONALLY,
    });

    expect(result.participantToken).toMatch(/^[a-f0-9]{64}$/);
    expect(participantModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        studyId: study.id,
        sequenceIndex: expect.any(Number),
        chatbotOrder: expect.arrayContaining([15, 25]),
        consentAccepted: true,
        consentTerm: study.consentTerm,
        ageGroup: ParticipantAgeGroup.AGE_25_34,
        chatbotExperience: ChatbotExperience.OCCASIONALLY,
        tokenHash: expect.not.stringContaining(result.participantToken),
      }),
      expect.objectContaining({ transaction: expect.anything() }),
    );
    expect(result.participantToken).not.toBe(
      (participantModel.create as jest.Mock).mock.calls[0][0].tokenHash,
    );
  });
});
