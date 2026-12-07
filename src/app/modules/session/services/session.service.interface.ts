import { GetUserResDto } from '@app/modules/user/dtos/responses/get-user-res.dto';
import { PostLoginResDto } from '@app/modules/session/dtos/responses/post-login-res.dto';
import { PostLoginReqDto } from '@app/modules/session/dtos/requests/post-login-req.dto';
import { PostCredentialsReqDto } from '@app/modules/session/dtos/requests/post-credentials-req.dto';
import { PostForgotPasswordReqDto } from '@app/modules/session/dtos/requests/post-forgot-password-req.dto';
import { PostResetPasswordReqDto } from '@app/modules/session/dtos/requests/post-reset-password-req.dto';
import { MessageResDto } from '@app/modules/session/dtos/responses/message-res.dto';

export interface SessionServiceInterface {
  postLogin(body: PostLoginReqDto): Promise<PostLoginResDto>;
  postCredentials(body: PostCredentialsReqDto): Promise<GetUserResDto>;
  refreshToken(token: string): Promise<PostLoginResDto>;
  authenticateAccessToken(token: string): Promise<number>;
  requestPasswordReset(body: PostForgotPasswordReqDto): Promise<MessageResDto>;
  resetPassword(body: PostResetPasswordReqDto): Promise<MessageResDto>;
}
