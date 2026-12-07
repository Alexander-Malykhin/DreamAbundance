import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ApiError } from '../errors/ApiError.js';

export const IMAGE_LIMITS = Object.freeze({
    fileBytes: 5 * 1024 * 1024,
    filesPerRequest: 5,
    filesPerProduct: 10,
    inputPixels: 25_000_000,
    outputEdge: 2000,
});

const storedPathPattern =
    /^\/uploads\/products\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp)$/;
const allowedFormats = new Set(['jpeg', 'png', 'webp']);

export const convertImage = async (buffer) => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw ApiError.badRequest('Изображение не передано');
    }

    if (buffer.length > IMAGE_LIMITS.fileBytes) {
        throw new ApiError(413, 'Размер изображения не должен превышать 5 МБ');
    }

    try {
        const options = { limitInputPixels: IMAGE_LIMITS.inputPixels, failOn: 'warning' };
        const metadata = await sharp(buffer, options).metadata();

        if (!allowedFormats.has(metadata.format) || (metadata.pages ?? 1) !== 1) {
            throw ApiError.badRequest('Допустимы только обычные JPEG, PNG и WebP без анимации');
        }

        return await sharp(buffer, options)
            .rotate()
            .resize({
                width: IMAGE_LIMITS.outputEdge,
                height: IMAGE_LIMITS.outputEdge,
                fit: 'inside',
                withoutEnlargement: true,
            })
            .webp({ quality: 85 })
            .toBuffer();
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw ApiError.badRequest('Не удалось прочитать изображение: проверьте формат и размер');
    }
};

export const imageFilePath = (publicPath, uploadDir) => {
    const match = typeof publicPath === 'string' && publicPath.match(storedPathPattern);

    if (!match) {
        throw new Error('Недопустимый сохранённый путь изображения');
    }

    return path.join(uploadDir, 'products', match[1]);
};

export const saveImage = async (buffer, uploadDir) => {
    const publicPath = `/uploads/products/${randomUUID()}.webp`;
    const filePath = imageFilePath(publicPath, uploadDir);
    await mkdir(path.dirname(filePath), { recursive: true });

    try {
        await writeFile(filePath, buffer, { flag: 'wx' });
    } catch (error) {
        if (error.code !== 'EEXIST') await unlink(filePath).catch(() => {});
        throw error;
    }

    return publicPath;
};

export const removeImage = async (publicPath, uploadDir) => {
    try {
        await unlink(imageFilePath(publicPath, uploadDir));
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
};

export const cleanupImages = async (publicPaths, uploadDir, logger = console) => {
    const results = await Promise.allSettled(
        publicPaths.map((publicPath) => removeImage(publicPath, uploadDir)),
    );

    results.forEach((result, index) => {
        if (result.status === 'rejected') {
            logger.error('Не удалось удалить файл изображения:', publicPaths[index], result.reason);
        }
    });
};
