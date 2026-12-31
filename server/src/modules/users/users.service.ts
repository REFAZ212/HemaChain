import type { Prisma, Role } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { hashPassword } from '../../core/auth/password.js';
import type { CreateUserInput, UpdateUserInput } from './users.schemas.js';

export const userPublicSelect = {
  id: true,
  email: true,
  name: true,
  roles: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

function assertRolesAllowed(allowedRoles: Role[], roles: Role[]): void {
  const unavailable = roles.find((role) => !allowedRoles.includes(role));
  if (unavailable) {
    throw new AppError(
      400,
      'ROLE_NOT_AVAILABLE',
      `Peran ${unavailable} tidak tersedia pada produk ini`,
    );
  }
}

export async function listUsers(
  ctx: AppContext,
  filters: { page: number; pageSize: number },
) {
  const skip = (filters.page - 1) * filters.pageSize;
  const [total, users] = await Promise.all([
    ctx.prisma.user.count(),
    ctx.prisma.user.findMany({
      select: userPublicSelect,
      orderBy: { id: 'asc' },
      skip,
      take: filters.pageSize,
    }),
  ]);
  return { data: users, page: filters.page, pageSize: filters.pageSize, total };
}

export async function createUser(ctx: AppContext, input: CreateUserInput) {
  assertRolesAllowed(ctx.allowedRoles, input.roles);
  const passwordHash = await hashPassword(input.password);
  return ctx.prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      roles: input.roles,
      isActive: input.isActive ?? true,
      facilityId: null,
    },
    select: userPublicSelect,
  });
}

export async function updateUser(ctx: AppContext, userId: number, input: UpdateUserInput) {
  if (input.roles) {
    assertRolesAllowed(ctx.allowedRoles, input.roles);
  }
  return ctx.prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      roles: input.roles,
      isActive: input.isActive,
    },
    select: userPublicSelect,
  });
}
