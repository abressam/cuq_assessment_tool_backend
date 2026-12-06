import { UnauthorizedException } from '@nestjs/common';
import { Chatbot } from '../../models/chatbot.model';
import { Study } from '../../models/study.model';
import { StudyChatbot } from '../../models/study-chatbot.model';
import { StudyParticipant } from '../../participants/models/study-participant.model';
import { CuqAssessment } from '../models/cuq-assessment.model';
import { CuqService } from './cuq.service';
import { Sequelize } from 'sequelize';

describe('CuqService participant consent gate', () => {
  it('rejects questionnaire access without a participant token', async () => {
    const studyModel = {
      findOne: jest.fn(),
    } as unknown as typeof Study;
    const chatbotModel = {} as unknown as typeof Chatbot;
    const studyChatbotModel = {} as unknown as typeof StudyChatbot;
    const assessmentModel = {} as unknown as typeof CuqAssessment;
    const participantModel = {
      findOne: jest.fn(),
    } as unknown as typeof StudyParticipant;
    const sequelize = {} as unknown as Sequelize;
    const service = new CuqService(
      sequelize,
      studyModel,
      chatbotModel,
      studyChatbotModel,
      assessmentModel,
      participantModel,
    );

    await expect(
      service.getQuestionnaire('share-token', 2, ''),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(studyModel.findOne).not.toHaveBeenCalled();
    expect(participantModel.findOne).not.toHaveBeenCalled();
  });
});
