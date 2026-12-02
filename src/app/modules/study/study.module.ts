import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '@app/modules/user/models/user.model';
import { ChatbotController } from './controllers/chatbot.controller';
import { StudyController } from './controllers/study.controller';
import { AdminGuard } from './guards/admin.guard';
import { Chatbot } from './models/chatbot.model';
import { Study } from './models/study.model';
import { StudyChatbot } from './models/study-chatbot.model';
import { ChatbotService } from './services/chatbot.service';
import { StudyService } from './services/study.service';

@Module({
  imports: [SequelizeModule.forFeature([User, Chatbot, Study, StudyChatbot])],
  providers: [AdminGuard, ChatbotService, StudyService],
  controllers: [ChatbotController, StudyController],
})
export class StudyModule {}
