import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import {
  componentFilterSchema,
  componentIdSchema,
  createComponentSchema,
  discardComponentSchema,
  updateComponentStatusSchema,
} from './stock.schemas.js';
import * as stockService from './stock.service.js';

function actorId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return req.user.id;
}

export function createStockController(ctx: AppContext) {
  return {
    list: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const filter = parseInput(componentFilterSchema, req.query);
      res.json(await stockService.listComponents(ctx, filter, pagination));
    },
    detail: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(componentIdSchema, req.params.id);
      res.json({ data: await stockService.getComponentDetail(ctx, id) });
    },
    create: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createComponentSchema, req.body);
      const component = await stockService.createComponent(ctx, input, actorId(req));
      res.status(201).json({ data: component });
    },
    updateStatus: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(componentIdSchema, req.params.id);
      const input = parseInput(updateComponentStatusSchema, req.body);
      const component = await stockService.updateComponentStatus(ctx, id, input, actorId(req));
      res.json({ data: component });
    },
    discard: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(componentIdSchema, req.params.id);
      const input = parseInput(discardComponentSchema, req.body);
      const component = await stockService.discardComponent(ctx, id, input, actorId(req));
      res.json({ data: component });
    },
  };
}
