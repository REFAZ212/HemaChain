import { z } from 'zod';
import type { PrismaClient, Role } from '@prisma/client';
import { AppError } from '../errors.js';
import { verifyPassword } from './password.js';
import { signAuthToken } from './token.js';

export const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  roles: Role[];
  isActive: boolean;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export async function login(
  prisma: PrismaClient,
  jwtSecret: string,
  input: LoginInput,
): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    select: {
      id: true,
      email: true,
      name: true,
      userRoles: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau kata sandi salah');
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau kata sandi salah');
  }

  // Map userRoles to roles array for API compatibility
  const roles = user.userRoles?.map(ur => ur.role) || [];

  return {
    token: signAuthToken(user.id, jwtSecret),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      roles,
      isActive: user.isActive,
    },
  };
}
