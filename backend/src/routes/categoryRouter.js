import { Router } from 'express';

import { categoryController } from '../controllers/categoryController.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { idParamsSchema } from '../validators/commonValidator.js';

import { createCategorySchema, updateCategorySchema } from '../validators/categoryValidator.js';

const router = Router();

router.use(authMiddleware);

router.get('/', categoryController.getAll);

router.get('/:id', validate(idParamsSchema, 'params'), categoryController.getById);

router.post('/', validate(createCategorySchema), categoryController.create);

router.patch(
    '/:id',
    validate(idParamsSchema, 'params'),
    validate(updateCategorySchema),
    categoryController.update,
);

router.delete('/:id', validate(idParamsSchema, 'params'), categoryController.delete);

export const categoryRouter = router;
