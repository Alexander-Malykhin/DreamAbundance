import { z } from 'zod';
import { paginationSchema, searchSchema } from './commonValidator.js';
import { emailSchema, passwordSchema } from './authValidator.js';

const userFields = z
    .object({
        name: z.string().trim().min(1, 'Укажите имя администратора').max(100),
        email: emailSchema,
        password: passwordSchema,
        isActive: z.boolean(),
    })
    .strict();

export const createUserSchema = userFields.extend({
    isActive: z.boolean().default(true),
});

export const updateUserSchema = userFields
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Не переданы данные для обновления',
    });

export const userQuerySchema = paginationSchema
    .extend({
        search: searchSchema,
        isActive: z
            .enum(['true', 'false'])
            .transform((value) => value === 'true')
            .optional(),
    })
    .strict();
