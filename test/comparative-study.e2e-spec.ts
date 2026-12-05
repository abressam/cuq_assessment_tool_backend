import request from 'supertest';
import {
  createStudyBody,
  createStudyE2eContext,
  makeMaximumScoreAnswers,
  seedChatbots,
  StudyE2eContext,
} from './helpers/study-e2e-context';

describe('Comparative study sequence (e2e)', () => {
  let context: StudyE2eContext;

  beforeEach(async () => {
    context = await createStudyE2eContext();
  });

  afterEach(async () => {
    await context.close();
  });

  it('requires the assigned order and rejects duplicate CUQ submissions', async () => {
    seedChatbots(context.database, [1, 2]);

    const studyResponse = await request(context.app.getHttpServer())
      .post('/study')
      .set('Authorization', 'Bearer owner-token')
      .send(createStudyBody('comparative', [1, 2]))
      .expect(201);
    const study = studyResponse.body.study;
    const shareToken = study.sharePath.split('/').pop();
    const participation = await request(context.app.getHttpServer())
      .post(`${study.sharePath}/participants`)
      .send({ consentAccepted: true })
      .expect(201);
    const participantToken = participation.body.participantToken;
    const assignedOrder = participation.body.chatbotOrder.map(
      (chatbot: { id: number }) => chatbot.id,
    );

    await submitCuq(context, shareToken, participantToken, assignedOrder[1])
      .send({ answers: makeMaximumScoreAnswers() })
      .expect(409);

    const firstSubmission = await submitCuq(
      context,
      shareToken,
      participantToken,
      assignedOrder[0],
    )
      .send({ answers: makeMaximumScoreAnswers() })
      .expect(201);
    expect(firstSubmission.body.isComplete).toBe(false);
    expect(firstSubmission.body.nextChatbot.id).toBe(assignedOrder[1]);

    await submitCuq(context, shareToken, participantToken, assignedOrder[0])
      .send({ answers: makeMaximumScoreAnswers() })
      .expect(409);

    const finalSubmission = await submitCuq(
      context,
      shareToken,
      participantToken,
      assignedOrder[1],
    )
      .send({ answers: makeMaximumScoreAnswers() })
      .expect(201);
    expect(finalSubmission.body.isComplete).toBe(true);
  });
});

function submitCuq(
  context: StudyE2eContext,
  shareToken: string,
  participantToken: string,
  chatbotId: number,
) {
  return request(context.app.getHttpServer())
    .post(`/public/studies/${shareToken}/chatbots/${chatbotId}/cuq`)
    .set('x-participant-token', participantToken);
}
