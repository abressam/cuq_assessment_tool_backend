import request from 'supertest';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../src/app/modules/study/participants/participant.constants';
import {
  createStudyBody,
  createStudyE2eContext,
  seedChatbots,
  StudyE2eContext,
} from './helpers/study-e2e-context';

describe('Study flow validation (e2e)', () => {
  let context: StudyE2eContext;

  beforeEach(async () => {
    context = await createStudyE2eContext();
  });

  afterEach(async () => {
    await context.close();
  });

  it('rejects invalid chatbot counts for the selected study design', async () => {
    seedChatbots(context.database, [1]);

    await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', 'Bearer owner-token')
      .send(createStudyBody('comparative', [1]))
      .expect(400);

    await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', 'Bearer owner-token')
      .send(createStudyBody('simple', []))
      .expect(400);
  });

  it('requires consent, demographics when enabled, and a participant token', async () => {
    seedChatbots(context.database, [1]);

    const studyResponse = await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', 'Bearer owner-token')
      .send(createStudyBody('simple', [1], true))
      .expect(201);
    const sharePath = studyResponse.body.study.sharePath;

    await request(context.app.getHttpServer())
      .post(`${sharePath}/participants`)
      .send({ consentAccepted: false })
      .expect(400);

    await request(context.app.getHttpServer())
      .post(`${sharePath}/participants`)
      .send({ consentAccepted: true })
      .expect(400);

    await request(context.app.getHttpServer())
      .post(`${sharePath}/participants`)
      .send({
        consentAccepted: true,
        ageGroup: Object.values(ParticipantAgeGroup)[0],
        chatbotExperience: Object.values(ChatbotExperience)[0],
      })
      .expect(201);

    const shareToken = sharePath.split('/').pop();
    await request(context.app.getHttpServer())
      .get(`/public/studies/${shareToken}/chatbots/1/cuq`)
      .expect(401);
  });

  it('rejects CUQ submissions that do not contain all 16 answers', async () => {
    seedChatbots(context.database, [1]);

    const studyResponse = await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', 'Bearer owner-token')
      .send(createStudyBody('simple', [1]))
      .expect(201);
    const sharePath = studyResponse.body.study.sharePath;
    const shareToken = sharePath.split('/').pop();
    const participation = await request(context.app.getHttpServer())
      .post(`${sharePath}/participants`)
      .send({ consentAccepted: true })
      .expect(201);

    await request(context.app.getHttpServer())
      .post(`/public/studies/${shareToken}/chatbots/1/cuq`)
      .set('x-participant-token', participation.body.participantToken)
      .send({ answers: [] })
      .expect(400);
  });
});
