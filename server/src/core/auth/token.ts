import jwt from 'jsonwebtoken';
import { AppError } from '../errors.js';

const TOKEN_TTL = '12h';

export function signAuthToken(userId: number, secret: string): string {
  return jwt.sign({}, secret, {
    subject: String(userId),
    expiresIn: TOKEN_TTL,
  });
}

export function verifyAuthToken(token: string, secret: string): number {
  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload === 'string' || !payload.sub) {
      throw new Error('Token tidak memiliki subjek');
    }
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new Error('Subjek token tidak valid');
    }
    return userId;
  } catch {
    throw new AppError(401, 'UNAUTHENTICATED', 'Sesi tidak valid atau sudah berakhir');
  }
}
