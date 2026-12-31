import { z } from 'zod';

export const COMPONENT_TYPES = ['PRBC', 'TC', 'FFP'] as const;
export const COMPONENT_STATUSES = [
  'AVAILABLE',
  'QUARANTINED',
  'ALLOCATED',
  'DISTRIBUTED',
  'EXPIRED',
  'DISCARDED',
] as const;
export const BLOOD_GROUPS = ['A', 'B', 'AB', 'O'] as const;
export const RHESUS_VALUES = ['POSITIVE', 'NEGATIVE'] as const;
export const DISCARD_REASONS = ['EXPIRED', 'DAMAGED', 'EXCURSION', 'OTHER'] as const;

export const createComponentSchema = z
  .object({
    code: z.string().trim().min(1, 'Kode minimal 1 karakter').max(60).optional(),
    type: z.enum(COMPONENT_TYPES),
    bloodGroup: z.enum(BLOOD_GROUPS),
    rhesus: z.enum(RHESUS_VALUES),
    volume: z.coerce.number().positive('Volume harus lebih dari 0'),
    productionDate: z.coerce.date(),
    expiresAt: z.coerce.date(),
    source: z.string().trim().min(1, 'Sumber wajib diisi').max(120),
  })
  .strict()
  .refine((data) => !Number.isNaN(data.productionDate.getTime()), {
    message: 'Tanggal produksi tidak valid',
    path: ['productionDate'],
  })
  .refine((data) => !Number.isNaN(data.expiresAt.getTime()), {
    message: 'Tanggal kedaluwarsa tidak valid',
    path: ['expiresAt'],
  })
  .refine((data) => data.expiresAt > data.productionDate, {
    message: 'Tanggal kedaluwarsa harus setelah tanggal produksi',
    path: ['expiresAt'],
  });

export type CreateComponentInput = z.infer<typeof createComponentSchema>;

export const updateComponentStatusSchema = z
  .object({
    status: z.enum(COMPONENT_STATUSES),
    reason: z.string().trim().min(1, 'Alasan wajib diisi').max(200).optional(),
  })
  .strict()
  .refine((data) => data.status !== 'DISCARDED', {
    message: 'Gunakan endpoint buang komponen untuk status DIBUANG',
    path: ['status'],
  });

export type UpdateComponentStatusInput = z.infer<typeof updateComponentStatusSchema>;

export const discardComponentSchema = z
  .object({
    reason: z.enum(DISCARD_REASONS),
    note: z.string().trim().max(200).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.reason === 'OTHER' && !data.note) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['note'],
        message: 'Catatan wajib diisi untuk alasan lainnya',
      });
    }
  });

export type DiscardComponentInput = z.infer<typeof discardComponentSchema>;

export const componentIdSchema = z.coerce.number().int().positive();

export const componentFilterSchema = z.object({
  type: z.enum(COMPONENT_TYPES).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  rhesus: z.enum(RHESUS_VALUES).optional(),
  status: z.enum(COMPONENT_STATUSES).optional(),
});

export type ComponentFilter = z.infer<typeof componentFilterSchema>;
