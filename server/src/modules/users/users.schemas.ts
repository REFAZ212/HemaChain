import { z } from 'zod';

export const roleSchema = z.enum([
  'ADMIN',
  'STOCK_OFFICER',
  'HOSPITAL_STAFF',
  'DONOR_OFFICER',
  'LAB_OFFICER',
]);

const rolesSchema = z
  .array(roleSchema)
  .min(1, 'Minimal satu peran')
  .refine((roles) => new Set(roles).size === roles.length, {
    message: 'Peran tidak boleh duplikat',
  });

export const createUserSchema = z.object({
  email: z.string().email('Format email tidak valid').transform((value) => value.toLowerCase()),
  name: z.string().trim().min(1, 'Nama wajib diisi'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
  roles: rolesSchema,
  isActive: z.boolean().optional(),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(1, 'Nama wajib diisi').optional(),
    roles: rolesSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Minimal satu field harus diubah',
  });

export const userIdSchema = z.coerce.number().int().positive();

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
