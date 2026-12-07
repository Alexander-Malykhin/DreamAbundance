import { Router } from 'express';
import { categoryRouter } from './categoryRouter.js';
import { authRouter } from './authRouter.js';
import { productRouter } from './productRouter.js';
import { userRouter } from './userRouter.js';
import { catalogRouter } from './catalogRouter.js';

const router = Router();

router.use('/categories', categoryRouter);
router.use('/auth', authRouter);
router.use('/products', productRouter);
router.use('/users', userRouter);
router.use('/catalog', catalogRouter);

export const apiRouter = router;
