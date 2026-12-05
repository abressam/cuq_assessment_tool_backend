import { ParticipantProgressResDto } from '../dtos/responses/participant-progress-res.dto';
import { ParticipantSessionResDto } from '../dtos/responses/participant-session-res.dto';
import { PublicStudyResDto } from '../dtos/responses/public-study-res.dto';
import { StartParticipationDto } from '../dtos/requests/start-participation-req.dto';

export interface PublicStudyControllerInterface {
  getPublicStudy(shareToken: string): Promise<PublicStudyResDto>;
  startParticipation(
    shareToken: string,
    body: StartParticipationDto,
  ): Promise<ParticipantSessionResDto>;
  getParticipation(
    shareToken: string,
    participantToken: string,
  ): Promise<ParticipantProgressResDto>;
}
