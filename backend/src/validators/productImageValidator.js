import { z } from 'zod';
import { idNumberSchema, idSchema } from './commonValidator.js';

export const productImagesParamsSchema = z.object({
    productId: idSchema,
});

export const productImageParamsSchema = productImagesParamsSchema.extend({
    id: idSchema,
});

export const updateProductImageSchema = z
    .strictObject({
        isMain: z.literal(true).optional(),
        sort: z.number().int().min(1).max(1_000_000).optional(),
    })
    .refine((value) => Object.keys(value).length > 0, 'Не переданы данные для обновления');

export const reorderProductImagesSchema = z.strictObject({
    imageIds: z
        .array(idNumberSchema)
        .min(1, 'Передайте изображения товара')
        .max(10)
        .refine((ids) => new Set(ids).size === ids.length, 'Изображения не должны повторяться'),
});
