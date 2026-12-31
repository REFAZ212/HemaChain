import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { parsePagination } from '../../core/http/pagination.js';
import { parseInput } from '../../core/http/validation.js';
import { createUserSchema, updateUserSchema, userIdSchema } from './users.schemas.js';
import * as usersService from './users.service.js';

export function createUsersController(ctx: AppContext) {
  return {
    list: async (req: Request, res: Response): Promise<void> => {
      const pagination = parsePagination(req.query);
      const result = await usersService.listUsers(ctx, pagination);
      res.json(result);
    },
    create: async (req: Request, res: Response): Promise<void> => {
      const input = parseInput(createUserSchema, req.body);
      const user = await usersService.createUser(ctx, input);
      res.status(201).json({ data: user });
    },
    update: async (req: Request, res: Response): Promise<void> => {
      const userId = parseInput(userIdSchema, req.params.id);
      const input = parseInput(updateUserSchema, req.body);
      const user = await usersService.updateUser(ctx, userId, input);
      res.json({ data: user });
    },
  };
}
