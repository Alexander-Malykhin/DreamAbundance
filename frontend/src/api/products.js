import api from './client.js';

export const getProducts = async (params = {}) => {
    const { data } = await api.get('/products', { params });

    return data;
};

export const getProductById = async (id) => {
    const { data } = await api.get(`/products/${id}`);

    return data;
};

export const createProduct = async (product) => {
    const { data } = await api.post('/products', product);

    return data;
};

export const updateProduct = async (id, product) => {
    const { data } = await api.patch(`/products/${id}`, product);

    return data;
};

export const deleteProduct = async (id) => {
    await api.delete(`/products/${id}`);
};

export const getProductsStats = async () => {
    const { data } = await api.get('/products/stats');

    return data;
};
