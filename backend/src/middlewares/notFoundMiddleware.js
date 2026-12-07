import { ApiError } from '../errors/ApiError.js';

export const notFoundMiddleware = (req, res, next) => {
    return next(ApiError.notFound('Маршрут не найден'));
};
