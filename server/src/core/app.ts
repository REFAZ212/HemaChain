import { existsSync } from 'node:fs';
import path from 'node:path';
import type { PrismaClient } from '@prisma/client';
import express, { type Express } from 'express';
import { createAuthModule } from './auth/auth.module.js';
import { createAuthGuards } from './auth/auth.middleware.js';
import { systemClock, type Clock } from './clock.js';
import { createConfigModule } from './http/config.module.js';
import { notFoundHandler, createErrorHandler } from './middleware/error-handler.js';
import type { AppContext } from './context.js';
import { EventBus } from './events.js';
import { consoleLogger, type Logger } from './logger.js';
import { ModuleRegistry, type FeatureModule } from './registry.js';
import { repoRoot } from '../config/env.js';
import type { ProductRuntime } from '../config/product-runtime.js';
import { usersModule } from '../modules/users/index.js';

export interface CreateAppOptions {
  prisma: PrismaClient;
  runtime: ProductRuntime;
  jwtSecret: string;
  modules?: FeatureModule[];
  clock?: Clock;
  logger?: Logger;
}

export function createApp(options: CreateAppOptions): Express {
  const { prisma, runtime, jwtSecret } = options;
  const clock = options.clock ?? systemClock;
  const logger = options.logger ?? consoleLogger;
  const events = new EventBus();
  const auth = createAuthGuards(prisma, jwtSecret);
  const ctx: AppContext = {
    prisma,
    events,
    clock,
    rules: runtime.rules,
    allowedRoles: runtime.allowedRoles,
    componentTypes: [...runtime.config.features.componentTypes],
    allocationStrategy: runtime.config.features.allocation,
    logger,
    auth,
  };

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const modules: FeatureModule[] = [
    createAuthModule(jwtSecret),
    usersModule,
    createConfigModule(runtime),
    ...(options.modules ?? []),
  ];
  new ModuleRegistry(runtime).mount(app, ctx, modules);

  app.use('/api', notFoundHandler);

  const clientDist = path.resolve(repoRoot, 'client/dist');
  const indexHtml = path.join(clientDist, 'index.html');
  if (existsSync(indexHtml)) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method === 'GET') {
        res.sendFile(indexHtml);
        return;
      }
      next();
    });
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));
  return app;
}
