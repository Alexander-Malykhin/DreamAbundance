import api from './client.js';

export const getDashboardStats = async () => {
    const [products, categories] = await Promise.all([
        api.get('/products/stats'),
        api.get('/categories'),
    ]);

    return {
        products: products.data.all,
        activeProducts: products.data.active,
        hiddenProducts: products.data.hidden,
        categories: categories.data.length,
    };
};

export const getRecentProducts = async () => {
    const { data } = await api.get('/products', {
        params: {
            page: 1,
            limit: 4,
            sortBy: 'updatedAt',
            sortOrder: 'desc',
        },
    });

    return data.items;
};
