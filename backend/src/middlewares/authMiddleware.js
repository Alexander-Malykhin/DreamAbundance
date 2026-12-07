import { ApiError } from '../errors/ApiError.js';
import { User, serializeUser } from '../models/User.js';
import { verifyAccessToken } from '../services/authService.js';

export const authMiddleware = async (req, res, next) => {
    const authorization = req.get('authorization');
    const match =
        typeof authorization === 'string' ? /^Bearer ([^\s]+)$/i.exec(authorization) : null;

    if (!match) {
        throw ApiError.unauthorized('Требуется вход администратора');
    }

    const token = verifyAccessToken(match[1]);
    const user = await User.unscoped().findByPk(token.id, {
        attributes: ['id', 'name', 'email', 'isActive', 'tokenVersion', 'createdAt', 'updatedAt'],
    });

    if (!user || !user.isActive || user.tokenVersion !== token.version) {
        throw ApiError.unauthorized('Сессия недействительна. Войдите снова');
    }

    req.user = serializeUser(user);
    return next();
};
