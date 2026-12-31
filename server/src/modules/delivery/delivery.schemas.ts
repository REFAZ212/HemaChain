import { z } from 'zod';

export const SHIPMENT_STATUSES = ['PREPARING', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED'] as const;

const temperatureValue = z.coerce
  .number({ invalid_type_error: 'Nilai suhu wajib diisi' })
  .finite('Nilai suhu tidak valid')
  .transform((value) => Math.round(value * 10) / 10);

export const createShipmentSchema = z
  .object({
    hospitalId: z.coerce.number().int().positive('Rumah sakit wajib dipilih'),
    coolBoxId: z.coerce.number().int().positive('Cool box wajib dipilih'),
    requestId: z.coerce.number().int().positive().optional(),
    componentIds: z
      .array(z.coerce.number().int().positive())
      .min(1, 'Pilih minimal satu komponen')
      .max(100)
      .refine((values) => new Set(values).size === values.length, {
        message: 'Komponen yang dipilih tidak boleh duplikat',
      }),
    departedAt: z.coerce.date(),
    departureTemp: temperatureValue,
  })
  .strict();

export type CreateShipmentInput = z.infer<typeof createShipmentSchema>;

export const receiveShipmentSchema = z
  .object({
    arrivalTemp: temperatureValue,
    receivedAt: z.coerce.date().optional(),
  })
  .strict();

export type ReceiveShipmentInput = z.infer<typeof receiveShipmentSchema>;

export const shipmentIdSchema = z.coerce.number().int().positive();

export const shipmentFilterSchema = z.object({
  status: z.enum(SHIPMENT_STATUSES).optional(),
});

export type ShipmentFilter = z.infer<typeof shipmentFilterSchema>;
