import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import {
  createDonationSchema,
  createDonorSchema,
  donationFilterSchema,
  donationIdSchema,
  donorFilterSchema,
  donorIdSchema,
  updateDonorSchema,
} from './donors.schemas.js';
import * as donorsService from './donors.service.js';

function actorId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu');
  }
  return req.user.id;
}

export function createDonorsController(ctx: AppContext) {
  return {
    listDonors: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const filter = parseInput(donorFilterSchema, req.query);
      res.json(await donorsService.listDonors(ctx, filter, pagination));
    },
    donorDetail: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(donorIdSchema, req.params.id);
      res.json({ data: await donorsService.getDonorDetail(ctx, id) });
    },
    createDonor: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createDonorSchema, req.body);
      res.status(201).json({ data: await donorsService.createDonor(ctx, input) });
    },
    updateDonor: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(donorIdSchema, req.params.id);
      const input = parseInput(updateDonorSchema, req.body);
      res.json({ data: await donorsService.updateDonor(ctx, id, input) });
    },
    deactivateDonor: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(donorIdSchema, req.params.id);
      res.json({ data: await donorsService.deactivateDonor(ctx, id) });
    },
    listDonations: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const filter = parseInput(donationFilterSchema, req.query);
      res.json(await donorsService.listDonations(ctx, filter, pagination));
    },
    donationDetail: async (req: Request, res: Response): Promise<void> => {
      const id = parseInput(donationIdSchema, req.params.id);
      res.json({ data: await donorsService.getDonationDetail(ctx, id) });
    },
    createDonation: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createDonationSchema, req.body);
      const donation = await donorsService.createDonation(ctx, input, actorId(req));
      res.status(201).json({ data: donation });
    },
  };
}
