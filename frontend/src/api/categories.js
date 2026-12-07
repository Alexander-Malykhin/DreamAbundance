import api from './client.js';

export const getCategories = async () => {
    const { data } = await api.get('/categories');

    return data;
};

export const getCategoryById = async (id) => {
    const { data } = await api.get(`/categories/${id}`);

    return data;
};

export const createCategory = async (category) => {
    const { data } = await api.post('/categories', category);

    return data;
};

export const updateCategory = async (id, category) => {
    const { data } = await api.patch(`/categories/${id}`, category);

    return data;
};

export const deleteCategory = async (id) => {
    await api.delete(`/categories/${id}`);
};
