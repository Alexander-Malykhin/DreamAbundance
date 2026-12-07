import { sequelize } from '../config/database.js';
import { env } from '../config/env.js';
import { ApiError } from '../errors/ApiError.js';
import { Product } from '../models/Product.js';
import { ProductImage } from '../models/ProductImage.js';
import { IMAGE_LIMITS, cleanupImages, convertImage, saveImage } from '../utils/imageStorage.js';

const imageOrder = [
    ['isMain', 'DESC'],
    ['sort', 'ASC'],
    ['id', 'ASC'],
];

class ProductImageService {
    async requireProduct(productId, transaction) {
        const product = await Product.findByPk(productId, {
            ...(transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {}),
        });

        if (!product) throw ApiError.notFound('Товар не найден');
        return product;
    }

    async getAll(productId) {
        await this.requireProduct(productId);
        return ProductImage.findAll({ where: { productId }, order: imageOrder });
    }

    async setMain(productId, imageId, transaction) {
        await ProductImage.update({ isMain: false }, { where: { productId }, transaction });
        await ProductImage.update(
            { isMain: true },
            { where: { id: imageId, productId }, transaction },
        );
    }

    async upload(productId, files) {
        if (!Array.isArray(files) || files.length === 0) {
            throw ApiError.badRequest('Добавьте изображения в поле images');
        }

        if (files.length > IMAGE_LIMITS.filesPerRequest) {
            throw ApiError.badRequest('За один запрос можно загрузить не более 5 изображений');
        }

        await this.requireProduct(productId);
        const buffers = [];
        for (const file of files) buffers.push(await convertImage(file.buffer));

        const savedPaths = [];

        try {
            return await sequelize.transaction(async (transaction) => {
                await this.requireProduct(productId, transaction);
                const current = await ProductImage.findAll({
                    where: { productId },
                    order: imageOrder,
                    transaction,
                });

                if (current.length + files.length > IMAGE_LIMITS.filesPerProduct) {
                    throw ApiError.badRequest('У товара может быть не более 10 изображений');
                }

                const lastSort = current.reduce((max, image) => Math.max(max, image.sort), 0);
                const created = [];

                for (let index = 0; index < buffers.length; index += 1) {
                    const publicPath = await saveImage(buffers[index], env.uploadDir);
                    savedPaths.push(publicPath);
                    created.push(
                        await ProductImage.create(
                            {
                                productId,
                                path: publicPath,
                                isMain: false,
                                sort: lastSort + index + 1,
                            },
                            { transaction },
                        ),
                    );
                }

                const main = current.find((image) => image.isMain) ?? current[0] ?? created[0];
                await this.setMain(productId, main.id, transaction);
                for (const image of created) image.isMain = image.id === main.id;
                return created;
            });
        } catch (error) {
            await cleanupImages(savedPaths, env.uploadDir);
            throw error;
        }
    }

    async update(productId, id, data) {
        return sequelize.transaction(async (transaction) => {
            await this.requireProduct(productId, transaction);
            const image = await ProductImage.findOne({ where: { id, productId }, transaction });

            if (!image) throw ApiError.notFound('Изображение не найдено');

            if (data.isMain === true) await this.setMain(productId, id, transaction);
            if (data.sort !== undefined) await image.update({ sort: data.sort }, { transaction });
            return image.reload({ transaction });
        });
    }

    async reorder(productId, imageIds) {
        return sequelize.transaction(async (transaction) => {
            // Upload, delete, selecting a main photo and reorder share this product lock.
            await this.requireProduct(productId, transaction);
            const current = await ProductImage.findAll({ where: { productId }, transaction });
            const byId = new Map(current.map((image) => [image.id, image]));

            if (
                imageIds.length === 0 ||
                imageIds.length !== current.length ||
                new Set(imageIds).size !== imageIds.length ||
                imageIds.some((id) => !byId.has(id))
            ) {
                throw ApiError.conflict(
                    'Список фотографий изменился. Обновите товар и повторите изменение порядка.',
                );
            }

            for (const [index, id] of imageIds.entries()) {
                const image = byId.get(id);
                await image.update({ sort: index + 1, isMain: index === 0 }, { transaction });
            }

            return ProductImage.findAll({ where: { productId }, order: imageOrder, transaction });
        });
    }

    async delete(productId, id) {
        const publicPath = await sequelize.transaction(async (transaction) => {
            await this.requireProduct(productId, transaction);
            const image = await ProductImage.findOne({ where: { id, productId }, transaction });

            if (!image) throw ApiError.notFound('Изображение не найдено');

            const savedPath = image.path;
            await image.destroy({ transaction });
            const remaining = await ProductImage.findAll({
                where: { productId },
                order: imageOrder,
                transaction,
            });

            if (remaining.length > 0) {
                const main = remaining.find((item) => item.isMain) ?? remaining[0];
                await this.setMain(productId, main.id, transaction);
            }

            return savedPath;
        });

        await cleanupImages([publicPath], env.uploadDir);
    }

    async deleteProduct(id) {
        const publicPaths = await sequelize.transaction(async (transaction) => {
            const product = await this.requireProduct(id, transaction);
            const images = await ProductImage.findAll({ where: { productId: id }, transaction });
            // Explicit deletion also supports a database created before FK migrations.
            await ProductImage.destroy({ where: { productId: id }, transaction });
            await product.destroy({ transaction });
            return images.map((image) => image.path);
        });

        await cleanupImages(publicPaths, env.uploadDir);
    }
}

export const productImageService = new ProductImageService();
