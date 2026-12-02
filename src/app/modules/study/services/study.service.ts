import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize } from 'sequelize';
import { CreateStudyDto, isChatbotCountValidForDesign } from '../dtos/requests/create-study.dto';
import { PutStudyDto } from '../dtos/requests/put-study.dto';
import { Chatbot } from '../models/chatbot.model';
import { Study } from '../models/study.model';
import { StudyChatbot } from '../models/study-chatbot.model';
import { DeleteStudyResDto } from '../dtos/responses/delete-study-res.dto';
import { GetStudiesResDto } from '../dtos/responses/get-studies-res.dto';
import { GetStudyResDto } from '../dtos/responses/get-study-res.dto';
import { StudyServiceInterface } from './study.service.interface';

@Injectable()
export class StudyService implements StudyServiceInterface {
  constructor(
    @InjectConnection()
    private readonly sequelize: Sequelize,
    @InjectModel(Study)
    private readonly studyModel: typeof Study,
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
    @InjectModel(StudyChatbot)
    private readonly studyChatbotModel: typeof StudyChatbot,
  ) {}

  async getStudies(userId: number): Promise<GetStudiesResDto> {
    const studies = await this.studyModel.findAll({
      where: { userId },
      order: [['id', 'ASC']],
    });
    return {
      studies: await Promise.all(studies.map((study) => this.toDto(study))),
    };
  }

  async getStudy(userId: number, studyId: number): Promise<GetStudyResDto> {
    const study = await this.findOwnedStudy(userId, studyId);
    return { study: await this.toDto(study) };
  }

  async postStudy(
    userId: number,
    body: CreateStudyDto,
  ): Promise<GetStudyResDto> {
    const chatbotIds = body.chatbots.map(({ id }) => id);
    this.validateChatbotCount(body.designType, chatbotIds.length);
    await this.validateChatbotsExist(chatbotIds);

    const studyId = await this.sequelize.transaction(async (transaction) => {
      const study = await this.studyModel.create(
        {
          title: body.title,
          description: body.description,
          consentTerm: body.consentTerm,
          designType: body.designType,
          language: body.language,
          randomizeItems: body.randomizeItems ?? false,
          collectDemographics: body.collectDemographics ?? false,
          includeSus: body.includeSus ?? false,
          userId,
        },
        { transaction },
      );
      await this.studyChatbotModel.bulkCreate(
        chatbotIds.map((chatbotId) => ({ studyId: study.id, chatbotId })),
        { transaction },
      );
      return study.id;
    });

    return this.getStudy(userId, studyId);
  }

  async putStudy(
    userId: number,
    studyId: number,
    body: PutStudyDto,
  ): Promise<GetStudyResDto> {
    const study = await this.findOwnedStudy(userId, studyId);
    const currentLinks = await this.studyChatbotModel.findAll({
      where: { studyId },
      order: [['chatbotId', 'ASC']],
    });
    const chatbotIds =
      body.chatbots?.map(({ id }) => id) ??
      currentLinks.map(({ chatbotId }) => chatbotId);
    const designType = body.designType ?? study.designType;
    this.validateChatbotCount(designType, chatbotIds.length);

    if (body.chatbots) {
      await this.validateChatbotsExist(chatbotIds);
    }

    await this.sequelize.transaction(async (transaction) => {
      const { chatbots: _chatbots, ...studyChanges } = body;
      await study.update(studyChanges, { transaction });
      if (body.chatbots) {
        await this.studyChatbotModel.destroy({
          where: { studyId },
          transaction,
        });
        await this.studyChatbotModel.bulkCreate(
          chatbotIds.map((chatbotId) => ({ studyId, chatbotId })),
          { transaction },
        );
      }
    });

    return this.getStudy(userId, studyId);
  }

  async deleteStudy(
    userId: number,
    studyId: number,
  ): Promise<DeleteStudyResDto> {
    const study = await this.findOwnedStudy(userId, studyId);
    await this.sequelize.transaction(async (transaction) => {
      await this.studyChatbotModel.destroy({
        where: { studyId },
        transaction,
      });
      await study.destroy({ transaction });
    });
    return { statusCode: 200, message: 'Study successfully deleted' };
  }

  private async findOwnedStudy(
    userId: number,
    studyId: number,
  ): Promise<Study> {
    const study = await this.studyModel.findOne({
      where: { id: studyId, userId },
    });
    if (!study) {
      throw new NotFoundException('Study not found');
    }
    return study;
  }

  private validateChatbotCount(
    designType: Study['designType'],
    chatbotCount: number,
  ): void {
    if (!isChatbotCountValidForDesign(designType, chatbotCount)) {
      throw new BadRequestException(
        'simple studies require one chatbot; comparative studies require two or three',
      );
    }
  }

  private async validateChatbotsExist(chatbotIds: number[]): Promise<void> {
    const chatbots = await this.chatbotModel.findAll({
      attributes: ['id'],
      where: { id: { [Op.in]: chatbotIds } },
    });
    if (chatbots.length !== chatbotIds.length) {
      throw new BadRequestException('One or more chatbots do not exist');
    }
  }

  private async toDto(study: Study) {
    const links = await this.studyChatbotModel.findAll({
      where: { studyId: study.id },
      order: [['chatbotId', 'ASC']],
    });
    const chatbotIds = links.map(({ chatbotId }) => chatbotId);
    const chatbots = chatbotIds.length
      ? await this.chatbotModel.findAll({
          where: { id: { [Op.in]: chatbotIds } },
        })
      : [];
    const chatbotById = new Map(
      chatbots.map((chatbot) => [
        chatbot.id,
        {
          id: chatbot.id,
          name: chatbot.name,
          description: chatbot.description,
        },
      ]),
    );

    return {
      id: study.id,
      title: study.title,
      description: study.description,
      consentTerm: study.consentTerm,
      designType: study.designType,
      language: study.language,
      randomizeItems: study.randomizeItems,
      collectDemographics: study.collectDemographics,
      includeSus: study.includeSus,
      chatbots: chatbotIds
        .map((chatbotId) => chatbotById.get(chatbotId))
        .filter((chatbot) => chatbot !== undefined),
    };
  }
}
