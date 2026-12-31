import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import {
  allocateRequestSchema,
  createHospitalSchema,
  createRequestSchema,
  requestFilterSchema,
  requestIdSchema,
} from './requests.schemas.js';
import * as requestsService from './requests.service.js';

function actor(req: Request): { id: number; roles: NonNullable<Request['user']>['roles'] } {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return { id: req.user.id, roles: req.user.roles };
}

export function createRequestsController(ctx: AppContext) {
  return {
    listHospitals: async (_req: Request, res: Response): Promise<void> => {
      res.json({ data: await requestsService.listHospitals(ctx) });
    },
    createHospital: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createHospitalSchema, req.body);
      res.status(201).json({ data: await requestsService.createHospital(ctx, input) });
    },
    list: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const filter = parseInput(requestFilterSchema, req.query);
      res.json(await requestsService.listRequests(ctx, filter, pagination));
    },
    detail: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(requestIdSchema, req.params.id);
      res.json({ data: await requestsService.getRequestDetail(ctx, id) });
    },
    create: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createRequestSchema, req.body);
      const request = await requestsService.createRequest(ctx, input, actor(req).id);
      res.status(201).json({ data: request });
    },
    allocate: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(requestIdSchema, req.params.id);
      const input = parseInput(allocateRequestSchema, req.body);
      const request = await requestsService.allocateRequestLine(ctx, id, input, actor(req).id);
      res.json({ data: request });
    },
    cancel: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(requestIdSchema, req.params.id);
      const request = await requestsService.cancelRequest(ctx, id, actor(req));
      res.json({ data: request });
    },
  };
}
