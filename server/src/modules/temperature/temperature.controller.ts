import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import {
  componentIdSchema,
  createEquipmentSchema,
  createTemperatureLogSchema,
  equipmentIdSchema,
  placeComponentSchema,
  updateEquipmentSchema,
} from './temperature.schemas.js';
import * as service from './temperature.service.js';
import { DEFAULT_COMPONENT_TEMPERATURE_RANGES } from './temperature.constants.js';

function actorId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return req.user.id;
}

export function createTemperatureController(ctx: AppContext) {
  return {
    listEquipment: async (_req: Request, res: Response): Promise<void> => {
      res.json({
        data: await service.listEquipment(ctx),
        componentRanges: Object.entries(DEFAULT_COMPONENT_TEMPERATURE_RANGES).map(
          ([componentType, range]) => ({
            componentType,
            min: range.min,
            max: range.max,
          }),
        ),
      });
    },
    createEquipment: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createEquipmentSchema, req.body);
      res.status(201).json({ data: await service.createEquipment(ctx, input) });
    },
    updateEquipment: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(equipmentIdSchema, req.params.id);
      const input = parseInput(updateEquipmentSchema, req.body);
      res.json({ data: await service.updateEquipment(ctx, id, input) });
    },
    listLogs: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(equipmentIdSchema, req.params.id);
      const pagination = parsePagination(req.query);
      res.json(await service.listTemperatureLogs(ctx, id, pagination));
    },
    createLog: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(equipmentIdSchema, req.params.id);
      const input = parseInput(createTemperatureLogSchema, req.body);
      const log = await service.createTemperatureLog(ctx, id, input, actorId(req));
      res.status(201).json({ data: log });
    },
    placeComponent: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(componentIdSchema, req.params.id);
      const input = parseInput(placeComponentSchema, req.body);
      res.json({ data: await service.placeComponent(ctx, id, input) });
    },
    removeComponent: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(componentIdSchema, req.params.id);
      res.json({ data: await service.removeComponentFromEquipment(ctx, id) });
    },
  };
}
