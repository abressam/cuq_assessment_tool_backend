import { CuqQuestionnaireResDto } from '../dtos/responses/cuq-questionnaire-res.dto';
import { CuqResultResDto } from '../dtos/responses/cuq-result-res.dto';
import { SubmitCuqDto } from '../dtos/requests/submit-cuq-req.dto';

export interface CuqControllerInterface {
  getQuestionnaire(
    shareToken: string,
    chatbotId: number,
    participantToken: string,
  ): Promise<CuqQuestionnaireResDto>;
  submitAssessment(
    shareToken: string,
    chatbotId: number,
    participantToken: string,
    body: SubmitCuqDto,
  ): Promise<CuqResultResDto>;
}
