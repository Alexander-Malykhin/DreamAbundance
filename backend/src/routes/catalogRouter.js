import { Router } from 'express';
import { productController } from '../controllers/productController.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { idParamsSchema } from '../validators/commonValidator.js';
import { catalogProductQuerySchema } from '../validators/productValidator.js';

const router = Router();

router.get('/categories', productController.getPublicCategories);

router.get(
    '/products',
    validate(catalogProductQuerySchema, 'query'),
    productController.getPublicAll,
);

router.get('/products/:id', validate(idParamsSchema, 'params'), productController.getPublicById);

export const catalogRouter = router;
