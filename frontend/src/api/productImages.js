import api from './client.js';

export const getProductImages = async (productId) => {
    const { data } = await api.get(`/products/${productId}/images`);

    return data;
};

export const uploadProductImages = async (productId, files, onUploadProgress) => {
    const formData = new FormData();

    files.forEach((file) => {
        formData.append('images', file);
    });

    const { data } = await api.post(`/products/${productId}/images`, formData, {
        onUploadProgress,
    });

    return data;
};

export const updateProductImage = async (productId, imageId, payload) => {
    const { data } = await api.patch(`/products/${productId}/images/${imageId}`, payload);

    return data;
};

export const deleteProductImage = async (productId, imageId) => {
    await api.delete(`/products/${productId}/images/${imageId}`);
};

export const reorderProductImages = async (productId, imageIds) => {
    const { data } = await api.patch(`/products/${productId}/images/order`, { imageIds });

    return data;
};
