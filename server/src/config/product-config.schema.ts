import { z } from 'zod';

export const COMPONENT_TYPES = ['PRBC', 'TC', 'FFP'] as const;
export const ALLOCATION_STRATEGIES = ['MANUAL', 'FEFO'] as const;
export const FACILITY_TYPES = ['UTD', 'BDRS'] as const;

export const FEATURE_IDS = [
  'donorManagement',
  'labTesting',
  'fractionation',
  'temperatureMonitoring',
  'excursionAlert',
  'delivery',
  'expiryAlert',
  'csvExport',
] as const;

export type ComponentTypeValue = (typeof COMPONENT_TYPES)[number];
export type AllocationStrategy = (typeof ALLOCATION_STRATEGIES)[number];
export type FacilityTypeValue = (typeof FACILITY_TYPES)[number];
export type FeatureId = (typeof FEATURE_IDS)[number];

export const rulesSchema = z
  .object({
    expiryWarningDays: z.number().int().positive().default(7),
    minDonationIntervalDays: z.number().int().positive().default(60),
  })
  .strict()
  .default({ expiryWarningDays: 7, minDonationIntervalDays: 60 });

export const featuresSchema = z
  .object({
    componentTypes: z
      .array(z.enum(COMPONENT_TYPES))
      .min(1, 'Jenis Komponen minimal satu')
      .refine((values) => new Set(values).size === values.length, {
        message: 'Jenis Komponen tidak boleh duplikat',
      }),
    allocation: z.enum(ALLOCATION_STRATEGIES),
    donorManagement: z.boolean(),
    labTesting: z.boolean(),
    fractionation: z.boolean(),
    temperatureMonitoring: z.boolean(),
    excursionAlert: z.boolean(),
    delivery: z.boolean(),
    expiryAlert: z.boolean(),
    csvExport: z.boolean(),
  })
  .strict();

export const productConfigSchema = z
  .object({
    product: z.string().min(1),
    facilityType: z.enum(FACILITY_TYPES),
    features: featuresSchema,
    rules: rulesSchema,
  })
  .strict();

export type ProductConfigInput = z.input<typeof productConfigSchema>;
export type ProductConfig = z.output<typeof productConfigSchema>;
export type ProductFeatures = ProductConfig['features'];
export type ProductRules = ProductConfig['rules'];
