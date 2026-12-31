import { Router } from 'express';
import { login, loginSchema } from '../auth/auth.service.js';
import { parseInput } from '../http/validation.js';
import type { FeatureModule } from '../registry.js';

export function createAuthModule(jwtSecret: string): FeatureModule {
  return {
    id: 'core',
    register(router: Router, ctx): void {
      router.post('/auth/login', async (req, res) => {
        const input = parseInput(loginSchema, req.body);
        const result = await login(ctx.prisma, jwtSecret, input);
        res.json({ data: result });
      });
    },
  };
}
