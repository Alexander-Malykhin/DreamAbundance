import { z } from 'zod';

export const idNumberSchema = z.number().int().positive().max(2147483647);

export const idSchema = z
    .string()
    .trim()
    .regex(/^\d+$/, 'ID должен содержать только цифры')
    .transform(Number)
    .pipe(idNumberSchema);

export const idParamsSchema = z.object({ id: idSchema }).strict();

export const nameSchema = z
    .string()
    .trim()
    .min(1, 'Название не может быть пустым')
    .max(255, 'Название слишком длинное');

// Вход: JSON-число или десятичная строка. Выход: точная строка для DECIMAL(10,2).
export const priceSchema = z
    .union([z.number().finite().nonnegative(), z.string().trim()])
    .transform(String)
    .pipe(
        z
            .string()
            .regex(
                /^\d{1,8}(?:\.\d{1,2})?$/,
                'Цена: от 0 до 99999999.99, максимум два знака после точки',
            )
            .transform((value) => {
                const [whole, fraction = ''] = value.split('.');
                return `${BigInt(whole).toString()}.${fraction.padEnd(2, '0')}`;
            }),
    );

const positiveQueryInteger = z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive());

export const paginationSchema = z.object({
    page: positiveQueryInteger.pipe(z.number().max(1000000)).default(1),
    limit: positiveQueryInteger.pipe(z.number().max(100)).default(20),
});

export const searchSchema = z.string().trim().max(255).optional();
