import { ForeignKeyConstraintError, UniqueConstraintError, ValidationError } from 'sequelize';
import multer from 'multer';

import { ApiError } from '../errors/ApiError.js';

export const errorMiddleware = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof ApiError && error.status < 500) {
        return res.status(error.status).json({
            message: error.message,
        });
    }

    if (error instanceof multer.MulterError) {
        const tooLarge = error.code === 'LIMIT_FILE_SIZE';
        return res.status(tooLarge ? 413 : 400).json({
            message: tooLarge
                ? 'Изображение превышает 5 МиБ'
                : 'Ошибка загрузки: поле images, максимум 5 файлов за запрос',
        });
    }

    if (error.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Тело запроса слишком большое' });
    }

    if (error.status === 415) {
        return res.status(415).json({ message: 'Неподдерживаемый формат тела запроса' });
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'Некорректный JSON',
        });
    }

    if (error instanceof UniqueConstraintError) {
        return res.status(409).json({
            message: 'Запись уже существует',
        });
    }

    if (error instanceof ValidationError) {
        return res.status(400).json({
            message: 'Ошибка валидации данных',
        });
    }

    if (error instanceof ForeignKeyConstraintError) {
        return res.status(409).json({
            message: 'Операция нарушает связь между записями',
        });
    }

    console.error(error);

    return res.status(500).json({
        message: 'Внутренняя ошибка сервера',
    });
};
