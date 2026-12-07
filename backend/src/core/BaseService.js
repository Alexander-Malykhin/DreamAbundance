import { ApiError } from '../errors/ApiError.js';

export class BaseService {
    constructor(model, entityName = 'Запись') {
        this.model = model;
        this.entityName = entityName;
    }

    async getAll(options = {}) {
        return this.model.findAll({ order: [['id', 'ASC']], ...options });
    }

    async getById(id, options = {}) {
        const item = await this.model.findByPk(id, options);

        if (!item) {
            throw ApiError.notFound(`${this.entityName} не найдена`);
        }

        return item;
    }

    async findOne(options = {}) {
        return this.model.findOne(options);
    }

    async create(data) {
        return this.model.create(data);
    }

    async update(id, data) {
        const item = await this.getById(id);

        return item.update(data);
    }

    async delete(id) {
        const deletedCount = await this.model.destroy({
            where: { id },
        });

        if (deletedCount === 0) {
            throw ApiError.notFound(`${this.entityName} не найдена`);
        }
    }

    async count(options = {}) {
        return this.model.count(options);
    }

    async paginate({ page = 1, limit = 20, ...options } = {}) {
        const offset = (page - 1) * limit;

        const { count, rows } = await this.model.findAndCountAll({
            ...options,
            distinct: true,
            limit,
            offset,
        });

        return {
            items: rows,
            pagination: {
                page,
                limit,
                total: count,
                totalPages: Math.ceil(count / limit),
            },
        };
    }
}
