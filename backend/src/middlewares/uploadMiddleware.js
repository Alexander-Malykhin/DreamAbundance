import multer from 'multer';
import { ApiError } from '../errors/ApiError.js';
import { IMAGE_LIMITS } from '../utils/imageStorage.js';

const mimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadProductImages = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: IMAGE_LIMITS.fileBytes,
        files: IMAGE_LIMITS.filesPerRequest,
        fields: 0,
        parts: IMAGE_LIMITS.filesPerRequest + 1,
        fieldNameSize: 100,
        fieldSize: 1024,
        headerPairs: 50,
    },
    fileFilter(req, file, callback) {
        if (!mimeTypes.has(file.mimetype)) {
            return callback(ApiError.badRequest('Допустимы изображения JPEG, PNG и WebP'));
        }

        return callback(null, true);
    },
}).array('images', IMAGE_LIMITS.filesPerRequest);
