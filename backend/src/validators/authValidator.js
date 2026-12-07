import { z } from 'zod';

export const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .email('Укажите корректный email')
    .max(254);

export const passwordSchema = z
    .string()
    .min(12, 'Пароль должен содержать минимум 12 символов')
    .refine((value) => value.trim().length > 0, 'Пароль не может состоять только из пробелов')
    .max(72, 'Пароль слишком длинный')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
        message: 'Пароль должен занимать не более 72 байт UTF-8',
    });

const currentPasswordSchema = z
    .string()
    .min(1, 'Укажите пароль')
    .max(72)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
        message: 'Пароль должен занимать не более 72 байт UTF-8',
    });

export const loginSchema = z
    .object({
        email: emailSchema,
        password: currentPasswordSchema,
    })
    .strict();

export const changePasswordSchema = z
    .object({
        currentPassword: currentPasswordSchema,
        newPassword: passwordSchema,
    })
    .strict()
    .refine((data) => data.currentPassword !== data.newPassword, {
        message: 'Новый пароль должен отличаться от текущего',
        path: ['newPassword'],
    });
