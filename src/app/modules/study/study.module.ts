import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '@app/modules/user/models/user.model';
import { ChatbotController } from './controllers/chatbot.controller';
import { StudyController } from './controllers/study.controller';
import { CuqController } from './cuq/controllers/cuq.controller';
import { AdminGuard } from './guards/admin.guard';
import { CuqAssessment } from './cuq/models/cuq-assessment.model';
import { CuqService } from './cuq/services/cuq.service';
import { Chatbot } from './models/chatbot.model';
import { Study } from './models/study.model';
import { StudyChatbot } from './models/study-chatbot.model';
import { ChatbotService } from './services/chatbot.service';
import { StudyService } from './services/study.service';

@Module({
  imports: [
    SequelizeModule.forFeature([
      User,
      Chatbot,
      Study,
      StudyChatbot,
      CuqAssessment,
    ]),
  ],
  providers: [AdminGuard, ChatbotService, StudyService, CuqService],
  controllers: [ChatbotController, StudyController, CuqController],
})
export class StudyModule {}
