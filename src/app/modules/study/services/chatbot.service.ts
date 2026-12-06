import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CuqAssessment } from '../cuq/models/cuq-assessment.model';
import { Chatbot } from '../models/chatbot.model';
import { StudyChatbot } from '../models/study-chatbot.model';
import { PutChatbotDto } from '../dtos/requests/put-chatbot-req.dto';
import { DeleteChatbotResDto } from '../dtos/responses/delete-chatbot-res.dto';
import { GetChatbotResDto } from '../dtos/responses/get-chatbot-res.dto';
import { GetChatbotsResDto } from '../dtos/responses/get-chatbots-res.dto';
import { ChatbotServiceInterface } from './chatbot.service.interface';

@Injectable()
export class ChatbotService implements ChatbotServiceInterface {
  constructor(
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
    @InjectModel(StudyChatbot)
    private readonly studyChatbotModel: typeof StudyChatbot,
    @InjectModel(CuqAssessment)
    private readonly assessmentModel: typeof CuqAssessment,
  ) {}

  async getChatbots(): Promise<GetChatbotsResDto> {
    const chatbots = await this.chatbotModel.findAll({
      order: [['id', 'ASC']],
    });
    return { chatbots: chatbots.map((chatbot) => this.toDto(chatbot)) };
  }

  async getChatbot(chatbotId: number): Promise<GetChatbotResDto> {
    const chatbot = await this.findChatbot(chatbotId);
    return { chatbot: this.toDto(chatbot) };
  }

  async postChatbot(body: PutChatbotDto): Promise<GetChatbotResDto> {
    const chatbot = await this.chatbotModel.create({
      name: body.name,
      description: body.description,
      url: body.url,
    });
    return { chatbot: this.toDto(chatbot) };
  }

  async putChatbot(
    chatbotId: number,
    body: PutChatbotDto,
  ): Promise<GetChatbotResDto> {
    const chatbot = await this.findChatbot(chatbotId);
    await chatbot.update(body);
    return { chatbot: this.toDto(chatbot) };
  }

  async deleteChatbot(chatbotId: number): Promise<DeleteChatbotResDto> {
    const chatbot = await this.findChatbot(chatbotId);
    const studyCount = await this.studyChatbotModel.count({
      where: { chatbotId },
    });
    const assessmentCount = await this.assessmentModel.count({
      where: { chatbotId },
    });
    if (studyCount > 0 || assessmentCount > 0) {
      throw new ConflictException(
        'Chatbot is referenced by one or more studies or assessments',
      );
    }

    await chatbot.destroy();
    return { statusCode: 200, message: 'Chatbot successfully deleted' };
  }

  private async findChatbot(chatbotId: number): Promise<Chatbot> {
    const chatbot = await this.chatbotModel.findByPk(chatbotId);
    if (!chatbot) {
      throw new NotFoundException('Chatbot not found');
    }
    return chatbot;
  }

  private toDto(chatbot: Chatbot) {
    return {
      id: chatbot.id,
      name: chatbot.name,
      description: chatbot.description,
      url: chatbot.url,
    };
  }
}
