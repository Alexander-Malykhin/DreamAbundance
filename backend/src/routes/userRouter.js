import { Router } from 'express';
import { userController } from '../controllers/userController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { idParamsSchema } from '../validators/commonValidator.js';
import {
    createUserSchema,
    updateUserSchema,
    userQuerySchema,
} from '../validators/userValidator.js';

const router = Router();
router.use(authMiddleware);
router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});
router.get('/', validate(userQuerySchema, 'query'), userController.getAll);
router.get('/stats', userController.getStats);
router.get('/:id', validate(idParamsSchema, 'params'), userController.getById);
router.post('/', validate(createUserSchema), userController.create);
router.patch(
    '/:id',
    validate(idParamsSchema, 'params'),
    validate(updateUserSchema),
    userController.update,
);
router.delete('/:id', validate(idParamsSchema, 'params'), userController.delete);

export const userRouter = router;
