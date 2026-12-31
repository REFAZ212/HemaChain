import type { PrismaClient, Role } from '@prisma/client';
import type {
  AllocationStrategy,
  ComponentTypeValue,
  ProductRules,
} from '../config/product-config.schema.js';
import type { Clock } from './clock.js';
import type { EventBus } from './events.js';
import type { Logger } from './logger.js';
import type { RequestHandler } from 'express';

export interface AuthGuards {
  requireAuth: RequestHandler;
  requireRole: (...roles: Role[]) => RequestHandler;
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  roles: Role[];
}

export interface AppContext {
  prisma: PrismaClient;
  events: EventBus;
  clock: Clock;
  rules: ProductRules;
  allowedRoles: Role[];
  componentTypes: ComponentTypeValue[];
  allocationStrategy: AllocationStrategy;
  logger: Logger;
  auth: AuthGuards;
}
