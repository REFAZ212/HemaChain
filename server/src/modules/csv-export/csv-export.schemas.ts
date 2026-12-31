import { z } from 'zod';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const dateQuery = z
  .string()
  .trim()
  .min(1, 'Tanggal wajib diisi')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Tanggal tidak valid');

function parseStart(value: string): Date {
  return DATE_ONLY_PATTERN.test(value) ? new Date(`${value}T00:00:00.000Z`) : new Date(value);
}

function parseEnd(value: string): Date {
  return DATE_ONLY_PATTERN.test(value) ? new Date(`${value}T23:59:59.999Z`) : new Date(value);
}

export const csvExportQuerySchema = z
  .object({
    startDate: dateQuery.optional(),
    endDate: dateQuery.optional(),
  })
  .strict()
  .refine(
    (data) =>
      !data.startDate ||
      !data.endDate ||
      parseStart(data.startDate).getTime() <= parseEnd(data.endDate).getTime(),
    { message: 'Tanggal akhir tidak boleh sebelum tanggal awal', path: ['endDate'] },
  )
  .transform((data) => ({
    startDate: data.startDate ? parseStart(data.startDate) : undefined,
    endDate: data.endDate ? parseEnd(data.endDate) : undefined,
  }));

export type CsvExportQuery = z.infer<typeof csvExportQuerySchema>;
