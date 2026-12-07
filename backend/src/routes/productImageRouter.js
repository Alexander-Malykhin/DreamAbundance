import { Router } from 'express';
import { productImageController } from '../controllers/productImageController.js';
import { uploadProductImages } from '../middlewares/uploadMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import {
    productImageParamsSchema,
    productImagesParamsSchema,
    reorderProductImagesSchema,
    updateProductImageSchema,
} from '../validators/productImageValidator.js';

const router = Router({ mergeParams: true });

router.get('/', validate(productImagesParamsSchema, 'params'), productImageController.getAll);
router.post(
    '/',
    validate(productImagesParamsSchema, 'params'),
    uploadProductImages,
    productImageController.upload,
);
router.patch(
    '/order',
    validate(productImagesParamsSchema, 'params'),
    validate(reorderProductImagesSchema),
    productImageController.reorder,
);
router.patch(
    '/:id',
    validate(productImageParamsSchema, 'params'),
    validate(updateProductImageSchema),
    productImageController.update,
);
router.delete('/:id', validate(productImageParamsSchema, 'params'), productImageController.delete);

export const productImageRouter = router;
