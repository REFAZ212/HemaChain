import type { Prisma, Role } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { hashPassword } from '../../core/auth/password.js';
import type { CreateUserInput, UpdateUserInput } from './users.schemas.js';

export const userPublicSelect = {
  id: true,
  email: true,
  name: true,
  userRoles: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

type UserWithRoles = Prisma.UserGetPayload<{ select: typeof userPublicSelect }>;

const ROLE_ORDER: readonly Role[] = [
  'ADMIN',
  'STOCK_OFFICER',
  'HOSPITAL_STAFF',
  'DONOR_OFFICER',
  'LAB_OFFICER',
];

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  roles: Role[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function serializeUser(user: UserWithRoles): PublicUser {
  const roles = user.userRoles
    .map((userRole) => userRole.role)
    .sort((left, right) => ROLE_ORDER.indexOf(left) - ROLE_ORDER.indexOf(right));

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roles,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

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
  return {
    data: users.map(serializeUser),
    page: filters.page,
    pageSize: filters.pageSize,
    total,
  };
}

export async function createUser(ctx: AppContext, input: CreateUserInput) {
  assertRolesAllowed(ctx.allowedRoles, input.roles);
  const passwordHash = await hashPassword(input.password);
  const user = await ctx.prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      userRoles: { create: (input.roles || []).map((r) => ({ role: r })) },
      isActive: input.isActive ?? true,
      facilityId: null,
    },
    select: userPublicSelect,
  });
  return serializeUser(user);
}

export async function updateUser(ctx: AppContext, userId: number, input: UpdateUserInput) {
  if (input.roles) {
    assertRolesAllowed(ctx.allowedRoles, input.roles);
  }
  const user = await ctx.prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      userRoles: { create: (input.roles || []).map((r) => ({ role: r })) },
      isActive: input.isActive,
    },
    select: userPublicSelect,
  });
  return serializeUser(user);
}
