import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../errors.js';
import type { Logger } from '../logger.js';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Sumber daya tidak ditemukan' });
};

export function createErrorHandler(logger: Logger) {
  return (error: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (error instanceof AppError) {
      res.status(error.status).json({ error: error.code, message: error.message });
      return;
    }

    if (error instanceof ZodError) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Data yang dikirim tidak valid',
      });
      return;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        res.status(409).json({ error: 'CONFLICT', message: 'Data sudah digunakan' });
        return;
      }
      if (error.code === 'P2025') {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Data tidak ditemukan' });
        return;
      }
    }

    logger.error('Terjadi kesalahan yang tidak ditangani', {
      error: error instanceof Error ? error.message : String(error),
    });
    res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server' });
  };
}
