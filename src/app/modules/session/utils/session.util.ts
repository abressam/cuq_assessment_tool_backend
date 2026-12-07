import { sign, verify, JwtPayload, Secret } from 'jsonwebtoken';
import * as Crypto from 'crypto';

export type TokenType = 'access' | 'refresh';

export function getJsonWebToken(
  userId: number,
  secret: Secret,
  type: TokenType = 'access',
): string {
  return sign({ id: userId, type }, secret, {
    expiresIn: type === 'access' ? '1h' : '7d',
  });
}

export function checkJsonWebToken(
  token: string,
  secret: Secret,
  expectedType?: TokenType,
): JwtPayload {
  const payload = verify(token, secret);
  if (
    typeof payload === 'string' ||
    (expectedType && payload.type !== expectedType)
  ) {
    throw new Error('Invalid JWT payload');
  }
  return payload;
}

export function generatePasswordSalt(): string {
  return Crypto.randomBytes(16).toString('hex');
}

export function encodePassword(salt: string, password: string): string {
  return Crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}
/** Random token for a password reset link (URL-safe, 256 bits). */
export function generateResetToken(): string {
  return Crypto.randomBytes(32).toString('base64url');
}

/** Hash stored in place of the reset token itself. */
export function hashResetToken(token: string): string {
  return Crypto.createHash('sha256').update(token).digest('hex');
}
