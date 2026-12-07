import { SessionServiceInterface } from './session.service.interface';
import { ConfigService } from '@nestjs/config';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { GetUserResDto } from '@app/modules/user/dtos/responses/get-user-res.dto';
import { PostLoginResDto } from '@app/modules/session/dtos/responses/post-login-res.dto';
import { PostLoginReqDto } from '@app/modules/session/dtos/requests/post-login-req.dto';
import { PostCredentialsReqDto } from '@app/modules/session/dtos/requests/post-credentials-req.dto';
import {
  checkJsonWebToken,
  getJsonWebToken,
  encodePassword,
  generatePasswordSalt,
  generateResetToken,
  hashResetToken,
} from '@app/modules/session/utils/session.util';
import { User } from '@app/modules/user/models/user.model';
import { SessionToken } from '@app/modules/session/models/session-token.model';
import { PasswordResetToken } from '@app/modules/session/models/password-reset-token.model';
import { MailService } from '@app/modules/session/services/mail.service';
import { PostForgotPasswordReqDto } from '@app/modules/session/dtos/requests/post-forgot-password-req.dto';
import { PostResetPasswordReqDto } from '@app/modules/session/dtos/requests/post-reset-password-req.dto';
import { MessageResDto } from '@app/modules/session/dtos/responses/message-res.dto';

/** How long a reset link stays valid. */
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
/** Minimum gap between two reset emails for the same account. */
export const RESET_REQUEST_COOLDOWN_MS = 60 * 1000;
export const FORGOT_PASSWORD_MESSAGE =
  'If an account exists for this email, a password reset link has been sent';

@Injectable()
export class SessionService implements SessionServiceInterface {
  constructor(
    @InjectModel(User)
    private userModel: typeof User,
    @InjectModel(SessionToken)
    private sessionTokenModel: typeof SessionToken,
    @InjectModel(PasswordResetToken)
    private resetTokenModel: typeof PasswordResetToken,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Emails a one-time reset link. The answer is the same whether or not the account
   * exists, so the endpoint cannot be used to find out which emails are registered.
   */
  async requestPasswordReset(
    body: PostForgotPasswordReqDto,
  ): Promise<MessageResDto> {
    const logger = new Logger(SessionService.name);
    const user = await this.userModel.findOne({
      where: { email: body.email },
    });
    if (!user) return { message: FORGOT_PASSWORD_MESSAGE };

    const now = Date.now();
    const recent = await this.resetTokenModel.findOne({
      where: {
        userId: user.id,
        requestedAt: { [Op.gt]: new Date(now - RESET_REQUEST_COOLDOWN_MS) },
      },
    });
    if (recent) return { message: FORGOT_PASSWORD_MESSAGE };

    // Only the newest link works.
    await this.resetTokenModel.destroy({ where: { userId: user.id } });
    const token = generateResetToken();
    await this.resetTokenModel.create({
      userId: user.id,
      tokenHash: hashResetToken(token),
      expiresAt: new Date(now + RESET_TOKEN_TTL_MS),
      requestedAt: new Date(now),
    });

    const frontendUrl = (
      this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3001'
    ).replace(/\/+$/, '');
    const link = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await this.mailService.sendPasswordReset(
        { email: user.email, name: user.name },
        link,
        body.language ?? 'pt',
      );
    } catch (error) {
      logger.error(error);
    }
    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  /** Sets a new password from a valid reset link and signs the user out everywhere. */
  async resetPassword(body: PostResetPasswordReqDto): Promise<MessageResDto> {
    const record = await this.resetTokenModel.findOne({
      where: { tokenHash: hashResetToken(body.token) },
    });
    if (!record || record.expiresAt.getTime() <= Date.now()) {
      if (record) await record.destroy();
      throw new BadRequestException('Invalid or expired reset token');
    }
    const user = await this.userModel.findByPk(record.userId);
    if (!user) {
      await record.destroy();
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordSalt = generatePasswordSalt();
    await user.update({
      password: encodePassword(passwordSalt, body.password),
      passwordSalt,
    });
    await this.resetTokenModel.destroy({ where: { userId: user.id } });
    await this.sessionTokenModel.destroy({ where: { userId: user.id } });
    return { message: 'Password updated' };
  }

  async postLogin(body: PostLoginReqDto): Promise<PostLoginResDto> {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');

    const user = await this.userModel.findOne({
      where: {
        email: body?.email,
      },
    });

    this.validateCredentials(user);
    if (
      !user.passwordSalt ||
      user.password !== encodePassword(user.passwordSalt, body.password)
    ) {
      throw new UnauthorizedException('Invalid session');
    }

    const tokens = this.createTokens(user.id, secret);
    await this.sessionTokenModel.upsert({
      userId: user.id,
      refreshToken: tokens.refresh_token,
    });
    return tokens;
  }

  async postCredentials(body: PostCredentialsReqDto): Promise<GetUserResDto> {
    const passwordSalt = generatePasswordSalt();

    const user = await this.userModel
      .findOrCreate({
        where: {
          email: body.email,
        },
        defaults: {
          name: body.name,
          gender: body.gender,
          birthDate: body.birthDate,
          isAdmin: false,
          email: body.email,
          password: encodePassword(passwordSalt, body.password),
          passwordSalt,
        },
      })
      .then(([user, wasCreated]) => {
        this.validateRegister(wasCreated);
        return {
          name: user.name,
          gender: user.gender,
          birthDate: user.birthDate,
          isAdmin: user.isAdmin,
          email: user.email,
        };
      });

    return { user };
  }

  async refreshToken(token: string): Promise<PostLoginResDto> {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');
    let payload;

    try {
      payload = checkJsonWebToken(token, secret, 'refresh');
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const userId = payload.id;
    if (typeof userId !== 'number') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userModel.findByPk(userId);
    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const storedToken = await this.sessionTokenModel.findByPk(userId);
    if (!storedToken || storedToken.refreshToken !== token) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = this.createTokens(user.id, secret);
    const [updatedCount] = await this.sessionTokenModel.update(
      { refreshToken: tokens.refresh_token },
      { where: { userId: user.id, refreshToken: token } },
    );
    if (updatedCount !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return tokens;
  }

  async authenticateAccessToken(token: string): Promise<number> {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');
    let payload;

    try {
      payload = checkJsonWebToken(token, secret, 'access');
    } catch {
      throw new UnauthorizedException('Invalid session');
    }

    const userId = payload.id;
    if (typeof userId !== 'number') {
      throw new UnauthorizedException('Invalid session');
    }

    const user = await this.userModel.findByPk(userId, {
      attributes: ['id'],
    });
    if (!user) {
      throw new UnauthorizedException('Invalid session');
    }

    return user.id;
  }

  private validateCredentials(user: User | null): asserts user is User {
    if (!user) {
      throw new HttpException('Invalid session', HttpStatus.UNAUTHORIZED);
    }
  }

  private createTokens(userId: number, secret: string): PostLoginResDto {
    return {
      jwt: getJsonWebToken(userId, secret, 'access'),
      refresh_token: getJsonWebToken(userId, secret, 'refresh'),
    };
  }

  private validateRegister(wasCreated: boolean) {
    if (!wasCreated) {
      throw new HttpException('User already exists', HttpStatus.BAD_REQUEST);
    }
  }
}
