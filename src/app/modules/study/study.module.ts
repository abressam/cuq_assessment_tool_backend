import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '@app/modules/user/models/user.model';
import { ChatbotController } from './controllers/chatbot.controller';
import { StudyController } from './controllers/study.controller';
import { CuqController } from './cuq/controllers/cuq.controller';
import { AdminGuard } from './guards/admin.guard';
import { CuqAssessment } from './cuq/models/cuq-assessment.model';
import { CuqService } from './cuq/services/cuq.service';
import { PublicStudyController } from './participants/controllers/public-study.controller';
import { StudyParticipant } from './participants/models/study-participant.model';
import { PublicStudyService } from './participants/services/public-study.service';
import { Chatbot } from './models/chatbot.model';
import { Study } from './models/study.model';
import { StudyChatbot } from './models/study-chatbot.model';
import { StudyResultsController } from './results/study-results.controller';
import { StudyResultsService } from './results/study-results.service';
import { ChatbotService } from './services/chatbot.service';
import { ChatbotSeedService } from './services/chatbot-seed.service';
import { StudyService } from './services/study.service';

@Module({
  imports: [
    SequelizeModule.forFeature([
      User,
      Chatbot,
      Study,
      StudyChatbot,
      StudyParticipant,
      CuqAssessment,
    ]),
  ],
  providers: [
    AdminGuard,
    ChatbotService,
    ChatbotSeedService,
    StudyService,
    CuqService,
    PublicStudyService,
    StudyResultsService,
  ],
  controllers: [
    ChatbotController,
    StudyController,
    StudyResultsController,
    CuqController,
    PublicStudyController,
  ],
})
export class StudyModule {}
