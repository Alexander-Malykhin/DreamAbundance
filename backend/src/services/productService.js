import { Op, QueryTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { BaseService } from '../core/BaseService.js';
import { ApiError } from '../errors/ApiError.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { productImageService } from './productImageService.js';

const productFields = ['categoryId', 'name', 'description', 'ingredients', 'price', 'isActive'];

const productInclude = () => [
    { association: 'category', attributes: ['id', 'name'] },
    {
        association: 'images',
        separate: true,
        order: [
            ['isMain', 'DESC'],
            ['sort', 'ASC'],
            ['id', 'ASC'],
        ],
    },
];

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

class ProductService extends BaseService {
    constructor() {
        super(Product, 'Товарная позиция');
    }

    async requireCategory(categoryId, transaction) {
        const category = await Category.findByPk(categoryId, {
            attributes: ['id'],
            transaction,
            lock: transaction.LOCK.SHARE,
        });

        if (!category) {
            throw ApiError.notFound('Категория не найдена');
        }

        return category;
    }

    async getAll(query = {}) {
        const {
            page = 1,
            limit = 20,
            categoryId,
            search,
            isActive,
            sortBy = 'id',
            sortOrder = 'desc',
        } = query;

        const where = {};

        if (categoryId !== undefined) where.categoryId = categoryId;
        if (isActive !== undefined) where.isActive = isActive;

        if (search) {
            const pattern = `%${escapeLike(search)}%`;
            where[Op.or] = [
                { name: { [Op.like]: pattern } },
                { description: { [Op.like]: pattern } },
            ];
        }

        return this.paginate({
            page,
            limit,
            where,
            include: productInclude(),
            distinct: true,
            order: [[sortBy, sortOrder.toUpperCase()], ...(sortBy === 'id' ? [] : [['id', 'ASC']])],
        });
    }

    async getPublicAll(query = {}) {
        return this.getAll({ ...query, isActive: true });
    }

    async getStats() {
        const [row] = await sequelize.query(
            'SELECT COUNT(*) AS total, COALESCE(SUM(is_active = 1), 0) AS active FROM products',
            { type: QueryTypes.SELECT },
        );
        const all = Number(row.total);
        const active = Number(row.active);
        return { all, active, hidden: all - active };
    }

    async getPublicCategories() {
        return Category.findAll({
            attributes: ['id', 'name'],
            order: [
                ['name', 'ASC'],
                ['id', 'ASC'],
            ],
        });
    }

    async getById(id) {
        return super.getById(id, { include: productInclude() });
    }

    async getPublicById(id) {
        const product = await Product.findOne({
            where: { id, isActive: true },
            include: productInclude(),
        });

        if (!product) throw ApiError.notFound('Товарная позиция не найдена');

        return product;
    }

    async create(data) {
        return sequelize.transaction(async (transaction) => {
            await this.requireCategory(data.categoryId, transaction);

            const product = await Product.create(data, { fields: productFields, transaction });

            return Product.findByPk(product.id, { include: productInclude(), transaction });
        });
    }

    async update(id, data) {
        return sequelize.transaction(async (transaction) => {
            const product = await Product.findByPk(id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (!product) throw ApiError.notFound('Товарная позиция не найдена');

            if (data.categoryId !== undefined) {
                await this.requireCategory(data.categoryId, transaction);
            }

            await product.update(data, { fields: productFields, transaction });

            return Product.findByPk(id, { include: productInclude(), transaction });
        });
    }

    async delete(id) {
        await productImageService.deleteProduct(id);
    }
}

export const productService = new ProductService();
