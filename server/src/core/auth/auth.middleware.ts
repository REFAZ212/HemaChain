import type { PrismaClient, Role } from '@prisma/client';
import type { Request, RequestHandler } from 'express';
import { AppError } from '../errors.js';
import { verifyAuthToken } from './token.js';
import './auth.types.js';

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token;
}

export function createAuthGuards(prisma: PrismaClient, jwtSecret: string) {
  const requireAuth: RequestHandler = async (req, _res, next) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
      }
      const userId = verifyAuthToken(token, jwtSecret);
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, userRoles: true, isActive: true },
      });
      if (!user || !user.isActive) {
        throw new AppError(401, 'UNAUTHENTICATED', 'Sesi tidak valid atau pengguna nonaktif');
      }
      req.user = { id: user.id, email: user.email, name: user.name, roles: user.userRoles.map(ur => ur.role) };
      next();
    } catch (error) {
      next(error);
    }
  };

  const requireRole =
    (...roles: Role[]): RequestHandler =>
    (req, _res, next) => {
      if (!req.user) {
        next(new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu'));
        return;
      }
      const allowed = req.user.roles.some((role) => roles.includes(role));
      if (!allowed) {
        next(new AppError(403, 'FORBIDDEN', 'Anda tidak berhak mengakses sumber daya ini'));
        return;
      }
      next();
    };

  return { requireAuth, requireRole };
}
