import { DeleteChatbotResDto } from '../dtos/responses/delete-chatbot-res.dto';
import { GetChatbotResDto } from '../dtos/responses/get-chatbot-res.dto';
import { GetChatbotsResDto } from '../dtos/responses/get-chatbots-res.dto';
import { PutChatbotDto } from '../dtos/requests/put-chatbot.dto';

export interface ChatbotControllerInterface {
  getChatbots(): Promise<GetChatbotsResDto>;
  getChatbot(chatbotId: number): Promise<GetChatbotResDto>;
  postChatbot(body: PutChatbotDto): Promise<GetChatbotResDto>;
  putChatbot(
    chatbotId: number,
    body: PutChatbotDto,
  ): Promise<GetChatbotResDto>;
  deleteChatbot(chatbotId: number): Promise<DeleteChatbotResDto>;
}
