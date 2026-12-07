import { BaseService } from '../core/BaseService.js';
import { ApiError } from '../errors/ApiError.js';
import { Category } from '../models/Category.js';

class CategoryService extends BaseService {
    constructor() {
        super(Category, 'Категория');
    }

    async create(data) {
        const existingCategory = await this.findOne({
            where: {
                name: data.name,
            },
        });

        if (existingCategory) {
            throw ApiError.conflict('Категория уже существует');
        }

        return super.create(data);
    }

    async update(id, data) {
        const category = await this.getById(id);

        const existingCategory = await this.findOne({
            where: {
                name: data.name,
            },
        });

        if (existingCategory && existingCategory.id !== id) {
            throw ApiError.conflict('Категория с таким названием уже существует');
        }

        return category.update(data);
    }
}

export const categoryService = new CategoryService();
