import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parseInput } from '../../core/http/validation.js';
import { bagIdSchema, fractionateBagSchema } from './fractionation.schemas.js';
import * as fractionationService from './fractionation.service.js';

function actorId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return req.user.id;
}

export function createFractionationController(ctx: AppContext) {
  return {
    fractionate: async (req: Request, res: Response): Promise<void> => {
      const bagId = parseInput(bagIdSchema, req.params.id);
      const input = parseInput(fractionateBagSchema, req.body ?? {});
      const result = await fractionationService.fractionateBag(
        ctx,
        bagId,
        input,
        actorId(req),
      );
      res.status(201).json({ data: result });
    },
  };
}
