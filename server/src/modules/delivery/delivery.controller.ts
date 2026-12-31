import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import {
  createShipmentSchema,
  receiveShipmentSchema,
  shipmentFilterSchema,
  shipmentIdSchema,
} from './delivery.schemas.js';
import * as service from './delivery.service.js';

function actorId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return req.user.id;
}

export function createDeliveryController(ctx: AppContext) {
  return {
    list: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const filter = parseInput(shipmentFilterSchema, req.query);
      res.json(await service.listShipments(ctx, filter, pagination));
    },
    create: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createShipmentSchema, req.body);
      res.status(201).json({
        data: await service.createShipment(ctx, input, actorId(req)),
      });
    },
    receive: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(shipmentIdSchema, req.params.id);
      const input = parseInput(receiveShipmentSchema, req.body);
      res.json({ data: await service.receiveShipment(ctx, id, input, actorId(req)) });
    },
  };
}
