import request from 'supertest';
import {
  createStudyBody,
  createStudyE2eContext,
  makeMaximumScoreAnswers,
  OWNER_AUTH,
  OTHER_OWNER_AUTH,
  seedChatbots,
  StudyE2eContext,
} from './helpers/study-e2e-context';

describe('Study results and exports (e2e)', () => {
  let context: StudyE2eContext;

  beforeEach(async () => {
    context = await createStudyE2eContext();
  });

  afterEach(async () => {
    await context.close();
  });

  it('protects results by researcher and exports aggregate and participant data', async () => {
    seedChatbots(context.database, [1]);

    const studyResponse = await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', OWNER_AUTH)
      .send(createStudyBody('simple', [1]))
      .expect(201);
    const study = studyResponse.body.study;
    const shareToken = study.sharePath.split('/').pop();
    const participation = await request(context.app.getHttpServer())
      .post(`${study.sharePath}/participants`)
      .send({ consentAccepted: true })
      .expect(201);

    await request(context.app.getHttpServer())
      .post(`/public/studies/${shareToken}/chatbots/1/cuq`)
      .set('x-participant-token', participation.body.participantToken)
      .send({ answers: makeMaximumScoreAnswers() })
      .expect(201);

    await request(context.app.getHttpServer())
      .get(`/study/${study.id}/results`)
      .expect(401);

    await request(context.app.getHttpServer())
      .get(`/study/${study.id}/results`)
      .set('Authorization', OTHER_OWNER_AUTH)
      .expect(404);

    const results = await request(context.app.getHttpServer())
      .get(`/study/${study.id}/results`)
      .set('Authorization', OWNER_AUTH)
      .expect(200);
    expect(results.body).toMatchObject({
      participantCount: 1,
      completedParticipantCount: 1,
      chatbots: [{ assessmentCount: 1, meanScore: 100, medianScore: 100 }],
    });

    await request(context.app.getHttpServer())
      .get(`/study/${study.id}/export?format=invalid`)
      .set('Authorization', OWNER_AUTH)
      .expect(400);

    const csv = await request(context.app.getHttpServer())
      .get(`/study/${study.id}/export`)
      .set('Authorization', OWNER_AUTH)
      .expect(200)
      .expect('Content-Type', /text\/csv/);
    expect(csv.text).toContain('"participant_code"');
    expect(csv.text).toContain('"P0001"');

    const json = await request(context.app.getHttpServer())
      .get(`/study/${study.id}/export?format=json`)
      .set('Authorization', OWNER_AUTH)
      .expect(200)
      .expect('Content-Type', /application\/json/);
    expect(JSON.parse(json.text).assessments).toHaveLength(1);
  });
});
