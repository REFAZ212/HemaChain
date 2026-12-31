import { z } from 'zod';

const temperatureValue = z.coerce
  .number({ invalid_type_error: 'Nilai suhu wajib diisi' })
  .finite('Nilai suhu tidak valid');

export const createEquipmentSchema = z
  .object({
    code: z.string().trim().min(1, 'Kode peralatan wajib diisi').max(40),
    name: z.string().trim().min(1, 'Nama peralatan wajib diisi').max(120),
    type: z.string().trim().min(1).max(60).optional(),
    minTemperature: temperatureValue,
    maxTemperature: temperatureValue,
    location: z.string().trim().min(1, 'Lokasi wajib diisi').max(160),
  })
  .strict()
  .refine((data) => data.minTemperature < data.maxTemperature, {
    message: 'Suhu minimum harus lebih kecil dari suhu maksimum',
    path: ['maxTemperature'],
  });

export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;

export const updateEquipmentSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    type: z.string().trim().min(1).max(60).nullable().optional(),
    minTemperature: temperatureValue.optional(),
    maxTemperature: temperatureValue.optional(),
    location: z.string().trim().min(1).max(160).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Minimal satu field harus diubah',
  });

export type UpdateEquipmentInput = z.infer<typeof updateEquipmentSchema>;

export const equipmentIdSchema = z.coerce.number().int().positive();
export const componentIdSchema = z.coerce.number().int().positive();

export const createTemperatureLogSchema = z
  .object({
    temperature: temperatureValue,
    recordedAt: z.coerce.date().optional(),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export type CreateTemperatureLogInput = z.infer<typeof createTemperatureLogSchema>;

export const placeComponentSchema = z
  .object({
    equipmentId: equipmentIdSchema,
  })
  .strict();

export type PlaceComponentInput = z.infer<typeof placeComponentSchema>;
