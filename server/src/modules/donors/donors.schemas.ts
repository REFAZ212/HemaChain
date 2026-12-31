import { z } from 'zod';

export const BLOOD_GROUPS = ['A', 'B', 'AB', 'O'] as const;
export const RHESUS_VALUES = ['POSITIVE', 'NEGATIVE'] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional();

const optionalDate = z
  .union([z.coerce.date(), z.null()])
  .optional()
  .refine((value) => value === undefined || value === null || !Number.isNaN(value.getTime()), {
    message: 'Tanggal tidak valid',
  });

export const createDonorSchema = z
  .object({
    code: z.string().trim().min(1).max(40).optional(),
    fullName: z.string().trim().min(2, 'Nama pendonor minimal 2 karakter').max(120),
    bloodGroup: z.enum(BLOOD_GROUPS),
    rhesus: z.enum(RHESUS_VALUES),
    phone: optionalText(30),
    dateOfBirth: optionalDate,
    address: optionalText(300),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.dateOfBirth == null || data.dateOfBirth.getTime() <= Date.now(),
    { message: 'Tanggal lahir tidak boleh di masa depan', path: ['dateOfBirth'] },
  );

export type CreateDonorInput = z.infer<typeof createDonorSchema>;

export const updateDonorSchema = z
  .object({
    code: z.string().trim().min(1).max(40).optional(),
    fullName: z.string().trim().min(2, 'Nama pendonor minimal 2 karakter').max(120).optional(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    rhesus: z.enum(RHESUS_VALUES).optional(),
    phone: optionalText(30),
    dateOfBirth: optionalDate,
    address: optionalText(300),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus diubah',
  })
  .refine(
    (data) =>
      data.dateOfBirth == null || data.dateOfBirth.getTime() <= Date.now(),
    { message: 'Tanggal lahir tidak boleh di masa depan', path: ['dateOfBirth'] },
  );

export type UpdateDonorInput = z.infer<typeof updateDonorSchema>;

export const donorIdSchema = z.coerce.number().int().positive();

export const donorFilterSchema = z.object({
  search: z.string().trim().max(100).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export type DonorFilter = z.infer<typeof donorFilterSchema>;

export const donationIdSchema = z.coerce.number().int().positive();

export const createDonationSchema = z
  .object({
    donorId: z.coerce.number().int().positive('Pendonor wajib dipilih'),
    eventDate: z
      .coerce.date()
      .optional()
      .refine((value) => value === undefined || !Number.isNaN(value.getTime()), {
        message: 'Tanggal kegiatan tidak valid',
      }),
    hemoglobin: z.coerce
      .number({ invalid_type_error: 'Kadar Hb wajib diisi' })
      .finite('Kadar Hb tidak valid')
      .positive('Kadar Hb harus lebih dari 0'),
    systolic: z.coerce
      .number()
      .int('Tekanan sistolik harus bilangan bulat')
      .positive('Tekanan sistolik harus lebih dari 0')
      .optional(),
    diastolic: z.coerce
      .number()
      .int('Tekanan diastolik harus bilangan bulat')
      .positive('Tekanan diastolik harus lebih dari 0')
      .optional(),
    volume: z.coerce
      .number({ invalid_type_error: 'Volume wajib diisi' })
      .int('Volume harus bilangan bulat')
      .positive('Volume harus lebih dari 0'),
  })
  .strict()
  .refine(
    (data) => data.systolic === undefined || data.diastolic === undefined || data.systolic > data.diastolic,
    {
      message: 'Tekanan sistolik harus lebih besar dari diastolik',
      path: ['systolic'],
    },
  );

export type CreateDonationInput = z.infer<typeof createDonationSchema>;

export const donationFilterSchema = z.object({
  donorId: z.coerce.number().int().positive().optional(),
});

export type DonationFilter = z.infer<typeof donationFilterSchema>;
