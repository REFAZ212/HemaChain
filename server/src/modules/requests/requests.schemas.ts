import { z } from 'zod';

export const REQUEST_STATUSES = [
  'NEW',
  'PARTIALLY_FULFILLED',
  'FULFILLED',
  'CANCELLED',
] as const;
export const URGENCIES = ['ROUTINE', 'URGENT', 'EMERGENCY'] as const;

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(max).optional(),
  );

export const requestLineSchema = z
  .object({
    componentType: z.enum(['PRBC', 'TC', 'FFP']),
    bloodGroup: z.enum(['A', 'B', 'AB', 'O']),
    rhesus: z.enum(['POSITIVE', 'NEGATIVE']),
    quantity: z.coerce.number().int().positive('Jumlah harus lebih dari 0').max(1000),
  })
  .strict();

export const createRequestSchema = z
  .object({
    hospitalId: z.coerce.number().int().positive(),
    urgency: z.enum(URGENCIES).default('ROUTINE'),
    note: optionalText(500),
    lines: z.array(requestLineSchema).min(1, 'Minimal satu baris permintaan').max(20),
  })
  .strict();

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const allocateRequestSchema = z
  .object({
    requestLineId: z.coerce.number().int().positive(),
    componentIds: z
      .array(z.coerce.number().int().positive())
      .min(1, 'Pilih minimal satu komponen')
      .max(100)
      .refine((values) => new Set(values).size === values.length, {
        message: 'Komponen yang dipilih tidak boleh duplikat',
      })
      .optional(),
  })
  .strict();

export type AllocateRequestInput = z.infer<typeof allocateRequestSchema>;

export const requestIdSchema = z.coerce.number().int().positive();

export const requestFilterSchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
});

export type RequestFilter = z.infer<typeof requestFilterSchema>;

export const createHospitalSchema = z
  .object({
    name: z.string().trim().min(1, 'Nama rumah sakit wajib diisi').max(120),
    code: optionalText(30),
    address: optionalText(200),
    phone: optionalText(30),
  })
  .strict();

export type CreateHospitalInput = z.infer<typeof createHospitalSchema>;
