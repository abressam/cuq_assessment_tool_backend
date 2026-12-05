import request from 'supertest';
import {
  ChatbotExperience,
  ParticipantAgeGroup,
} from '../src/app/modules/study/participants/participant.constants';
import {
  createStudyBody,
  createStudyE2eContext,
  makeMaximumScoreAnswers,
  seedChatbots,
  StudyE2eContext,
} from './helpers/study-e2e-context';

describe('Public participant flow (e2e)', () => {
  let context: StudyE2eContext;

  beforeEach(async () => {
    context = await createStudyE2eContext();
  });

  afterEach(async () => {
    await context.close();
  });

  it('creates a study, accepts consent, and submits a localized CUQ', async () => {
    seedChatbots(context.database, [1]);

    const studyResponse = await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', 'Bearer owner-token')
      .send(createStudyBody('simple', [1], true))
      .expect(201);
    const study = studyResponse.body.study;
    const shareToken = study.sharePath.split('/').pop();

    expect(study.objective).toBe('Evaluate chatbot usability');
    expect(study.chatbots).toHaveLength(1);

    const publicStudy = await request(context.app.getHttpServer())
      .get(study.sharePath)
      .expect(200);
    expect(publicStudy.body.consentTerm).toBe('Consent for this study');
    expect(publicStudy.body.chatbots[0].id).toBe(1);

    const participation = await request(context.app.getHttpServer())
      .post(`${study.sharePath}/participants`)
      .send({
        consentAccepted: true,
        ageGroup: Object.values(ParticipantAgeGroup)[0],
        chatbotExperience: Object.values(ChatbotExperience)[0],
      })
      .expect(201);
    const participantToken = participation.body.participantToken;

    const progress = await request(context.app.getHttpServer())
      .get(`/public/studies/${shareToken}/participants/session`)
      .set('x-participant-token', participantToken)
      .expect(200);
    expect(progress.body.currentChatbot.id).toBe(1);
    expect(progress.body.isComplete).toBe(false);

    const questionnaire = await request(context.app.getHttpServer())
      .get(`/public/studies/${shareToken}/chatbots/1/cuq`)
      .set('x-participant-token', participantToken)
      .expect(200);
    expect(questionnaire.body.questions).toHaveLength(16);
    expect(questionnaire.body.questions[0].text).toBe(
      'A personalidade do chatbot era realista e envolvente.',
    );

    const submission = await request(context.app.getHttpServer())
      .post(`/public/studies/${shareToken}/chatbots/1/cuq`)
      .set('x-participant-token', participantToken)
      .send({ answers: makeMaximumScoreAnswers() })
      .expect(201);
    expect(submission.body.score).toBe(100);
    expect(submission.body.isComplete).toBe(true);

    const completedProgress = await request(context.app.getHttpServer())
      .get(`/public/studies/${shareToken}/participants/session`)
      .set('x-participant-token', participantToken)
      .expect(200);
    expect(completedProgress.body.isComplete).toBe(true);
    expect(completedProgress.body.completedChatbotIds).toEqual([1]);
  });
});
