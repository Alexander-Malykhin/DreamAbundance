import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authController } from '../controllers/authController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { changePasswordSchema, loginSchema } from '../validators/authValidator.js';

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { message: 'Слишком много попыток входа. Попробуйте через 15 минут' },
});

const passwordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Слишком много попыток смены пароля. Попробуйте позже' },
});

const router = Router();
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
router.get('/me', authMiddleware, authController.me);
router.post('/logout', authMiddleware, authController.logout);
router.patch(
    '/password',
    authMiddleware,
    passwordLimiter,
    validate(changePasswordSchema),
    authController.changePassword,
);

export const authRouter = router;
