import type { Request, Response } from 'express';
import type { AppContext } from '../../core/context.js';
import { parseInput } from '../../core/http/validation.js';
import { csvExportQuerySchema } from './csv-export.schemas.js';
import { exportCsv } from './csv-export.service.js';

export function createCsvExportController(ctx: AppContext) {
  return {
    exportCsv: async (req: Request, res: Response): Promise<void> => {
      const query = parseInput(csvExportQuerySchema, req.query);
      const result = await exportCsv(ctx, query);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(result.csv);
    },
  };
}
