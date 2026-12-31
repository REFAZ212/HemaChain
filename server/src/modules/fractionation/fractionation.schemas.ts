import { z } from 'zod';

const volumeSchema = z.coerce
  .number({ invalid_type_error: 'Volume tidak valid' })
  .finite('Volume tidak valid')
  .positive('Volume harus lebih dari 0');

const volumesSchema = z
  .object({
    PRBC: volumeSchema.optional(),
    TC: volumeSchema.optional(),
    FFP: volumeSchema.optional(),
  })
  .strict();

export const bagIdSchema = z.coerce.number().int().positive();

export const fractionateBagSchema = z
  .object({
    productionDate: z
      .coerce.date()
      .optional()
      .refine((value) => value === undefined || !Number.isNaN(value.getTime()), {
        message: 'Tanggal produksi tidak valid',
      }),
    volumes: volumesSchema.optional(),
  })
  .strict();

export type FractionateBagInput = z.infer<typeof fractionateBagSchema>;
