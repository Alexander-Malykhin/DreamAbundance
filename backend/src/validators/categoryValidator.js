import { z } from 'zod';
import { nameSchema } from './commonValidator.js';

export const createCategorySchema = z
    .object({
        name: nameSchema,
    })
    .strict();

export const updateCategorySchema = createCategorySchema;
