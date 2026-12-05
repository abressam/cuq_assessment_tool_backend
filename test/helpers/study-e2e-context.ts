import {
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { Op } from 'sequelize';
import { AuthGuard } from '../../src/app/modules/session/guards/auth.guard';
import { SessionService } from '../../src/app/modules/session/services/session.service';
import { CuqController } from '../../src/app/modules/study/cuq/controllers/cuq.controller';
import { CuqAssessment } from '../../src/app/modules/study/cuq/models/cuq-assessment.model';
import { CuqService } from '../../src/app/modules/study/cuq/services/cuq.service';
import { StudyController } from '../../src/app/modules/study/controllers/study.controller';
import { Chatbot } from '../../src/app/modules/study/models/chatbot.model';
import { Study } from '../../src/app/modules/study/models/study.model';
import { StudyChatbot } from '../../src/app/modules/study/models/study-chatbot.model';
import { PublicStudyController } from '../../src/app/modules/study/participants/controllers/public-study.controller';
import { StudyParticipant } from '../../src/app/modules/study/participants/models/study-participant.model';
import { PublicStudyService } from '../../src/app/modules/study/participants/services/public-study.service';
import { StudyResultsController } from '../../src/app/modules/study/results/study-results.controller';
import { StudyResultsService } from '../../src/app/modules/study/results/study-results.service';
import { StudyService } from '../../src/app/modules/study/services/study.service';

type Row = Record<string, unknown>;

export interface InMemoryDatabase {
  studies: Row[];
  chatbots: Row[];
  studyChatbots: Row[];
  participants: Row[];
  assessments: Row[];
  providers: Array<{ provide: unknown; useValue: unknown }>;
}

export interface StudyE2eContext {
  app: INestApplication;
  database: InMemoryDatabase;
  close(): Promise<void>;
}

export const OWNER_AUTH = 'Bearer owner-token';
export const OTHER_OWNER_AUTH = 'Bearer other-owner-token';

export async function createStudyE2eContext(): Promise<StudyE2eContext> {
  const database = createInMemoryDatabase();
  const moduleFixture = await Test.createTestingModule({
    controllers: [
      StudyController,
      PublicStudyController,
      CuqController,
      StudyResultsController,
    ],
    providers: [
      StudyService,
      PublicStudyService,
      CuqService,
      StudyResultsService,
      { provide: APP_GUARD, useClass: AuthGuard },
      ...database.providers,
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  await app.init();

  return {
    app,
    database,
    close: () => app.close(),
  };
}

export function seedChatbots(database: InMemoryDatabase, ids: number[]): void {
  for (const id of ids) {
    database.chatbots.push({
      id,
      name: `Chatbot ${id}`,
      description: `Description for chatbot ${id}`,
      url: `https://example.test/chatbot-${id}`,
    });
  }
}

export function createStudyBody(
  designType: 'simple' | 'comparative',
  chatbotIds: number[],
  collectDemographics = false,
) {
  return {
    title: 'Study title',
    description: 'Study description',
    objective: 'Evaluate chatbot usability',
    consentTerm: 'Consent for this study',
    designType,
    language: 'PT-BR',
    chatbots: chatbotIds.map((id) => ({ id })),
    collectDemographics,
  };
}

export function makeMaximumScoreAnswers() {
  return Array.from({ length: 16 }, (_, index) => ({
    questionId: index + 1,
    answer: index % 2 === 0 ? 5 : 1,
  }));
}

function createInMemoryDatabase(): InMemoryDatabase {
  const rows = {
    studies: [] as Row[],
    chatbots: [] as Row[],
    studyChatbots: [] as Row[],
    participants: [] as Row[],
    assessments: [] as Row[],
  };
  let nextStudyId = 1;
  let nextParticipantId = 1;
  let nextAssessmentId = 1;

  const matches = (row: Row, where: Row = {}): boolean =>
    Object.entries(where).every(([key, expected]) => {
      if (typeof expected === 'object' && expected !== null) {
        const includedValues = Reflect.get(expected, Op.in);
        if (Array.isArray(includedValues)) {
          return includedValues.includes(row[key]);
        }
      }
      return row[key] === expected;
    });

  const studyModel = {
    create: jest.fn(async (attributes: Row) => {
      const study = { ...attributes, id: nextStudyId++ };
      rows.studies.push(study);
      return study;
    }),
    findOne: jest.fn(
      async ({ where }: { where: Row }) =>
        rows.studies.find((study) => matches(study, where)) ?? null,
    ),
  };

  const chatbotModel = {
    findAll: jest.fn(async ({ where }: { where: Row }) =>
      rows.chatbots.filter((chatbot) => matches(chatbot, where)),
    ),
    findByPk: jest.fn(
      async (id: number) =>
        rows.chatbots.find((chatbot) => chatbot.id === id) ?? null,
    ),
  };

  const studyChatbotModel = {
    bulkCreate: jest.fn(async (links: Row[]) => {
      rows.studyChatbots.push(...links);
      return links;
    }),
    findAll: jest.fn(async ({ where }: { where: Row }) =>
      rows.studyChatbots.filter((link) => matches(link, where)),
    ),
    findOne: jest.fn(
      async ({ where }: { where: Row }) =>
        rows.studyChatbots.find((link) => matches(link, where)) ?? null,
    ),
  };

  const participantModel = {
    count: jest.fn(
      async ({ where }: { where: Row }) =>
        rows.participants.filter((participant) => matches(participant, where))
          .length,
    ),
    create: jest.fn(async (attributes: Row) => {
      const participant = { ...attributes, id: nextParticipantId++ };
      rows.participants.push(participant);
      return participant;
    }),
    findOne: jest.fn(
      async ({ where }: { where: Row }) =>
        rows.participants.find((participant) => matches(participant, where)) ??
        null,
    ),
    findAll: jest.fn(async ({ where }: { where: Row }) =>
      rows.participants.filter((participant) => matches(participant, where)),
    ),
  };

  const assessmentModel = {
    count: jest.fn(
      async ({ where }: { where: Row }) =>
        rows.assessments.filter((assessment) => matches(assessment, where))
          .length,
    ),
    create: jest.fn(async (attributes: Row) => {
      const assessment = { ...attributes, id: nextAssessmentId++ };
      rows.assessments.push(assessment);
      return assessment;
    }),
    findAll: jest.fn(async ({ where }: { where: Row }) =>
      rows.assessments.filter((assessment) => matches(assessment, where)),
    ),
  };

  const sequelize = {
    transaction: async <T>(
      callback: (transaction: { LOCK: { UPDATE: string } }) => Promise<T>,
    ): Promise<T> => callback({ LOCK: { UPDATE: 'UPDATE' } }),
  };
  const sessionService = {
    authenticateAccessToken: jest.fn(async (token: string) => {
      if (token === 'owner-token') {
        return 7;
      }
      if (token === 'other-owner-token') {
        return 8;
      }
      throw new UnauthorizedException('Invalid session');
    }),
  };

  return {
    ...rows,
    providers: [
      { provide: getConnectionToken(), useValue: sequelize },
      { provide: getModelToken(Study), useValue: studyModel },
      { provide: getModelToken(Chatbot), useValue: chatbotModel },
      { provide: getModelToken(StudyChatbot), useValue: studyChatbotModel },
      {
        provide: getModelToken(StudyParticipant),
        useValue: participantModel,
      },
      { provide: getModelToken(CuqAssessment), useValue: assessmentModel },
      { provide: SessionService, useValue: sessionService },
    ],
  };
}
