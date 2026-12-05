import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Chatbot } from '../models/chatbot.model';

export const DEFAULT_CHATBOTS = [
  {
    name: 'ChatGPT',
    description: 'External conversational AI chatbot by OpenAI.',
    url: 'https://chatgpt.com/',
  },
  {
    name: 'Claude',
    description: 'External conversational AI assistant by Anthropic.',
    url: 'https://claude.ai/',
  },
  {
    name: 'Gemini',
    description: 'External conversational AI assistant by Google.',
    url: 'https://gemini.google.com/',
  },
  {
    name: 'Microsoft Copilot',
    description: 'External AI assistant by Microsoft.',
    url: 'https://copilot.microsoft.com/',
  },
  {
    name: 'Perplexity',
    description: 'External AI-powered answer engine and chatbot.',
    url: 'https://www.perplexity.ai/',
  },
  {
    name: 'Grok',
    description: 'External conversational AI assistant by xAI.',
    url: 'https://grok.com/',
  },
  {
    name: 'DeepSeek',
    description: 'External conversational AI assistant by DeepSeek.',
    url: 'https://chat.deepseek.com/',
  },
  {
    name: 'Mistral Le Chat',
    description: 'External conversational AI assistant by Mistral AI.',
    url: 'https://chat.mistral.ai/',
  },
  {
    name: 'Meta AI',
    description: 'External conversational AI assistant by Meta.',
    url: 'https://www.meta.ai/',
  },
  {
    name: 'Qwen Chat',
    description: 'External conversational AI assistant by Qwen.',
    url: 'https://chat.qwen.ai/',
  },
];

const MIN_CHATBOT_COUNT = 10;

@Injectable()
export class ChatbotSeedService implements OnApplicationBootstrap {
  constructor(
    @InjectModel(Chatbot)
    private readonly chatbotModel: typeof Chatbot,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    let chatbotCount = await this.chatbotModel.count();
    if (chatbotCount >= MIN_CHATBOT_COUNT) {
      return;
    }

    for (const chatbot of DEFAULT_CHATBOTS) {
      if (chatbotCount >= MIN_CHATBOT_COUNT) {
        return;
      }

      const existingChatbot = await this.chatbotModel.findOne({
        where: { url: chatbot.url },
      });
      if (existingChatbot) {
        continue;
      }

      await this.chatbotModel.create(chatbot);
      chatbotCount += 1;
    }
  }
}
