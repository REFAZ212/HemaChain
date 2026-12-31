import { z } from 'zod';

export const BLOOD_GROUPS = ['A', 'B', 'AB', 'O'] as const;
export const RHESUS_VALUES = ['POSITIVE', 'NEGATIVE'] as const;
export const BAG_ELIGIBILITIES = ['PENDING', 'ELIGIBLE', 'NOT_ELIGIBLE'] as const;

export const bagIdSchema = z.coerce.number().int().positive();

export const bagFilterSchema = z.object({
  eligibility: z.enum(BAG_ELIGIBILITIES).optional(),
});

export type BagFilter = z.infer<typeof bagFilterSchema>;

export const labTestItemSchema = z
  .object({
    testName: z.string().trim().min(1, 'Nama uji wajib diisi').max(120),
    result: z.string().trim().min(1, 'Hasil uji wajib diisi').max(120),
    confirmedBloodGroup: z.enum(BLOOD_GROUPS).optional(),
    confirmedRhesus: z.enum(RHESUS_VALUES).optional(),
    testedAt: z
      .coerce.date()
      .optional()
      .refine((value) => value === undefined || !Number.isNaN(value.getTime()), {
        message: 'Waktu uji tidak valid',
      }),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export type LabTestItemInput = z.infer<typeof labTestItemSchema>;

export const createLabTestsSchema = z.union([
  labTestItemSchema,
  z
    .object({
      tests: z.array(labTestItemSchema).min(1, 'Minimal satu hasil uji').max(20),
    })
    .strict(),
]);

export type CreateLabTestsInput = z.infer<typeof createLabTestsSchema>;
