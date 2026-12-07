import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FORGOT_PASSWORD_MESSAGE,
  RESET_TOKEN_TTL_MS,
  SessionService,
} from './session.service';
import { MailService } from './mail.service';
import {
  encodePassword,
  hashResetToken,
} from '@app/modules/session/utils/session.util';
import { User } from '@app/modules/user/models/user.model';
import { SessionToken } from '@app/modules/session/models/session-token.model';
import { PasswordResetToken } from '@app/modules/session/models/password-reset-token.model';

function setup(
  options: { user?: Partial<User> | null; recent?: boolean } = {},
) {
  const user =
    options.user === null
      ? null
      : {
          id: 7,
          email: 'ana@pucpr.br',
          name: 'Ana',
          update: jest.fn(),
          ...options.user,
        };
  const userModel = {
    findOne: jest.fn().mockResolvedValue(user),
    findByPk: jest.fn().mockResolvedValue(user),
  } as unknown as typeof User;
  const sessionTokenModel = {
    destroy: jest.fn().mockResolvedValue(1),
  } as unknown as typeof SessionToken;
  const resetTokenModel = {
    findOne: jest.fn().mockResolvedValue(options.recent ? { id: 1 } : null),
    destroy: jest.fn().mockResolvedValue(0),
    create: jest.fn().mockResolvedValue({}),
  } as unknown as typeof PasswordResetToken;
  const config = {
    get: jest.fn((key: string) =>
      key === 'FRONTEND_URL' ? 'https://cuq-lab.onrender.com/' : undefined,
    ),
  } as unknown as ConfigService;
  const send = jest.fn().mockResolvedValue(undefined);
  const mail = { sendPasswordReset: send } as unknown as MailService;
  const service = new SessionService(
    userModel,
    sessionTokenModel,
    resetTokenModel,
    config,
    mail,
  );
  return { service, user, userModel, sessionTokenModel, resetTokenModel, send };
}

describe('SessionService password reset', () => {
  it('emails a link with a token whose hash is stored, never the token itself', async () => {
    const { service, resetTokenModel, send } = setup();

    const res = await service.requestPasswordReset({
      email: 'ana@pucpr.br',
      language: 'en',
    });

    expect(res.message).toBe(FORGOT_PASSWORD_MESSAGE);
    const [, link, language] = send.mock.calls[0] as [unknown, string, string];
    expect(language).toBe('en');
    expect(
      link.startsWith('https://cuq-lab.onrender.com/reset-password?token='),
    ).toBe(true);
    const token = decodeURIComponent(new URL(link).searchParams.get('token')!);
    const created = (resetTokenModel.create as jest.Mock).mock.calls[0][0];
    expect(created.tokenHash).toBe(hashResetToken(token));
    expect(created.tokenHash).not.toContain(token);
    expect(created.expiresAt.getTime() - created.requestedAt.getTime()).toBe(
      RESET_TOKEN_TTL_MS,
    );
  });

  it('gives the same answer and sends nothing for an unknown email', async () => {
    const { service, send } = setup({ user: null });

    const res = await service.requestPasswordReset({
      email: 'nobody@pucpr.br',
    });

    expect(res.message).toBe(FORGOT_PASSWORD_MESSAGE);
    expect(send).not.toHaveBeenCalled();
  });

  it('does not send a second email within the cooldown', async () => {
    const { service, send } = setup({ recent: true });

    await service.requestPasswordReset({ email: 'ana@pucpr.br' });

    expect(send).not.toHaveBeenCalled();
  });

  it('still answers normally when the email provider fails', async () => {
    const { service, send } = setup();
    send.mockRejectedValueOnce(new Error('Brevo returned 401'));

    await expect(
      service.requestPasswordReset({ email: 'ana@pucpr.br' }),
    ).resolves.toEqual({ message: FORGOT_PASSWORD_MESSAGE });
  });

  it('sets the new password, spends the token and ends existing sessions', async () => {
    const { service, user, resetTokenModel, sessionTokenModel } = setup();
    (resetTokenModel.findOne as jest.Mock).mockResolvedValue({
      userId: 7,
      expiresAt: new Date(Date.now() + 60_000),
      destroy: jest.fn(),
    });

    await service.resetPassword({ token: 'abc', password: 'nova1234' });

    const { password, passwordSalt } = (user!.update as jest.Mock).mock
      .calls[0][0];
    expect(password).toBe(encodePassword(passwordSalt, 'nova1234'));
    expect(resetTokenModel.destroy).toHaveBeenCalledWith({
      where: { userId: 7 },
    });
    expect(sessionTokenModel.destroy).toHaveBeenCalledWith({
      where: { userId: 7 },
    });
  });

  it('rejects an expired token and deletes it', async () => {
    const { service, user, resetTokenModel } = setup();
    const destroy = jest.fn();
    (resetTokenModel.findOne as jest.Mock).mockResolvedValue({
      userId: 7,
      expiresAt: new Date(Date.now() - 1),
      destroy,
    });

    await expect(
      service.resetPassword({ token: 'abc', password: 'nova1234' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(destroy).toHaveBeenCalled();
    expect(user!.update).not.toHaveBeenCalled();
  });

  it('rejects an unknown token', async () => {
    const { service } = setup();

    await expect(
      service.resetPassword({ token: 'nope', password: 'nova1234' }),
    ).rejects.toThrow('Invalid or expired reset token');
  });
});
