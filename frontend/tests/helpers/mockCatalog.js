import { vi } from 'vitest';

export const catalogCategories = [
    {
        id: 1,
        name: 'Бабл ти',
    },
    {
        id: 2,
        name: 'Лимонады',
    },
    {
        id: 3,
        name: 'Кофе',
    },
    {
        id: 4,
        name: 'Десерты',
    },
];

export const catalogProducts = [
    {
        id: 1,
        name: 'Бабл ти «Пикми»',
        categoryId: 1,
        price: '279.00',
        description: 'Ягодный бабл ти',
        ingredients: ['Молоко', 'Клубника', 'Тапиока'],
        images: [
            {
                id: 1,
                path: '/uploads/products/pickme.webp',
                isMain: true,
                sort: 1,
            },
        ],
    },
    {
        id: 2,
        name: 'Мохито',
        categoryId: 2,
        price: '250.00',
        description: 'Освежающий лимонад',
        ingredients: ['Лайм', 'Мята'],
        images: [],
    },
    {
        id: 3,
        name: 'Манго маракуйя',
        categoryId: 2,
        price: '250.00',
        description: 'Тропический напиток',
        ingredients: ['Манго', 'Маракуйя'],
        images: [],
    },
    {
        id: 4,
        name: 'Айс латте',
        categoryId: 3,
        price: '269.00',
        description: 'Холодный кофе',
        ingredients: ['Молоко', 'Кофе'],
        images: [],
    },
    {
        id: 5,
        name: 'Чизкейк',
        categoryId: 4,
        price: '320.00',
        description: 'Нежный десерт',
        ingredients: ['Сыр', 'Сливки'],
        images: [],
    },
];

export function createCatalogResponse({ page = 1, limit = 12, categoryId = null } = {}) {
    const products = catalogProducts.filter((product) => {
        return categoryId === null || product.categoryId === Number(categoryId);
    });

    const offset = (page - 1) * limit;

    return {
        items: products.slice(offset, offset + limit),

        pagination: {
            page,
            limit,
            total: products.length,
            totalPages: Math.ceil(products.length / limit),
        },
    };
}

export function configureCatalogMocks(api) {
    api.getCatalogCategories.mockReset();
    api.getCatalogProducts.mockReset();
    api.getCatalogProductById.mockReset();
    api.getAllCatalogProducts.mockReset();

    api.getCatalogCategories.mockImplementation(async () => {
        return catalogCategories;
    });

    api.getCatalogProducts.mockImplementation(async (params = {}) => {
        return createCatalogResponse(params);
    });

    api.getCatalogProductById.mockImplementation(async (id) => {
        return catalogProducts.find((product) => product.id === Number(id));
    });

    api.getAllCatalogProducts.mockImplementation(async () => {
        return catalogProducts;
    });
}

export function createCatalogApiMock() {
    return {
        getCatalogCategories: vi.fn(),
        getCatalogProducts: vi.fn(),
        getCatalogProductById: vi.fn(),
        getAllCatalogProducts: vi.fn(),
    };
}
