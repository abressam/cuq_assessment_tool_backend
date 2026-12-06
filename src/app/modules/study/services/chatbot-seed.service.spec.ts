import { Chatbot } from '../models/chatbot.model';
import { DEFAULT_CHATBOTS, ChatbotSeedService } from './chatbot-seed.service';

describe('ChatbotSeedService', () => {
  it('creates default chatbot records when the catalog is empty', async () => {
    const chatbotModel = {
      count: jest.fn().mockResolvedValue(0),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({}),
    } as unknown as typeof Chatbot;
    const seeder = new ChatbotSeedService(chatbotModel);

    await seeder.onApplicationBootstrap();

    expect(chatbotModel.create).toHaveBeenCalledTimes(10);
    expect(chatbotModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'ChatGPT' }),
    );
  });

  it('fills an existing catalog only up to ten without duplicating seed URLs', async () => {
    const chatbotModel = {
      count: jest.fn().mockResolvedValue(9),
      findOne: jest.fn(({ where }: { where: { url: string } }) =>
        Promise.resolve(
          where.url === DEFAULT_CHATBOTS[0].url ? { id: 1 } : null,
        ),
      ),
      create: jest.fn().mockResolvedValue({}),
    } as unknown as typeof Chatbot;
    const seeder = new ChatbotSeedService(chatbotModel);

    await seeder.onApplicationBootstrap();

    expect(chatbotModel.create).toHaveBeenCalledTimes(1);
    expect(chatbotModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ url: DEFAULT_CHATBOTS[1].url }),
    );
  });

  it('leaves catalogs with at least ten records unchanged', async () => {
    const chatbotModel = {
      count: jest.fn().mockResolvedValue(10),
      findOne: jest.fn(),
      create: jest.fn(),
    } as unknown as typeof Chatbot;
    const seeder = new ChatbotSeedService(chatbotModel);

    await seeder.onApplicationBootstrap();

    expect(chatbotModel.findOne).not.toHaveBeenCalled();
    expect(chatbotModel.create).not.toHaveBeenCalled();
  });
});
