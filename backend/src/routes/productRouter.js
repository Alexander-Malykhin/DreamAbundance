import { Router } from 'express';
import { productController } from '../controllers/productController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { idParamsSchema } from '../validators/commonValidator.js';
import {
    createProductSchema,
    productQuerySchema,
    updateProductSchema,
} from '../validators/productValidator.js';
import { productImageRouter } from './productImageRouter.js';

const router = Router();

router.use(authMiddleware);
router.use('/:productId/images', productImageRouter);

router.get('/', validate(productQuerySchema, 'query'), productController.getAll);
router.get('/stats', productController.getStats);
router.get('/:id', validate(idParamsSchema, 'params'), productController.getById);
router.post('/', validate(createProductSchema), productController.create);
router.patch(
    '/:id',
    validate(idParamsSchema, 'params'),
    validate(updateProductSchema),
    productController.update,
);
router.delete('/:id', validate(idParamsSchema, 'params'), productController.delete);

export const productRouter = router;
