import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import {
  bagFilterSchema,
  bagIdSchema,
  createLabTestsSchema,
} from './lab.schemas.js';
import * as labService from './lab.service.js';

function actorId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return req.user.id;
}

export function createLabController(ctx: AppContext) {
  return {
    listBags: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const filter = parseInput(bagFilterSchema, req.query);
      res.json(await labService.listBags(ctx, filter, pagination));
    },
    bagDetail: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(bagIdSchema, req.params.id);
      res.json({ data: await labService.getBagDetail(ctx, id) });
    },
    createTests: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(bagIdSchema, req.params.id);
      const input = parseInput(createLabTestsSchema, req.body);
      const bag = await labService.createLabTests(ctx, id, input, actorId(req));
      res.status(201).json({ data: bag });
    },
  };
}
