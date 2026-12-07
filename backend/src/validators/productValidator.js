import { z } from 'zod';
import {
    idNumberSchema,
    idSchema,
    nameSchema,
    paginationSchema,
    priceSchema,
    searchSchema,
} from './commonValidator.js';

// Defaults belong only to creation: PATCH must leave omitted fields unchanged.
const productSchema = z
    .object({
        categoryId: idNumberSchema,
        name: nameSchema,
        description: z.string().trim().max(5000, 'Описание слишком длинное').nullable().optional(),
        ingredients: z
            .array(z.string().trim().min(1, 'Название ингредиента не может быть пустым').max(255))
            .max(50, 'Допустимо не более 50 ингредиентов'),
        price: priceSchema,
        isActive: z.boolean(),
    })
    .strict();

export const createProductSchema = productSchema.extend({
    ingredients: productSchema.shape.ingredients.default([]),
    isActive: productSchema.shape.isActive.default(true),
});

export const updateProductSchema = productSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'Не переданы данные для обновления',
    });

const queryShape = {
    categoryId: idSchema.optional(),
    search: searchSchema,
    sortBy: z.enum(['id', 'name', 'price', 'createdAt', 'updatedAt']).default('id'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
};

export const productQuerySchema = paginationSchema
    .extend({
        ...queryShape,
        isActive: z
            .enum(['true', 'false'])
            .transform((value) => value === 'true')
            .optional(),
    })
    .strict();

// Public callers cannot request hidden products.
export const catalogProductQuerySchema = paginationSchema.extend(queryShape).strict();
