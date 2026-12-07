export const isValidProduct = (product) => {
    if (!product) return false;

    const price = Number(product.price);

    return (
        typeof product.name === 'string' &&
        product.name.trim().length > 0 &&
        product.name.trim().length <= 255 &&
        Number.isInteger(product.categoryId) &&
        product.categoryId > 0 &&
        product.price !== '' &&
        product.price !== null &&
        Number.isFinite(price) &&
        price >= 0 &&
        price <= 99999999.99 &&
        /^\d+(?:\.\d{1,2})?$/.test(String(product.price)) &&
        (product.description?.length ?? 0) <= 5000 &&
        Array.isArray(product.ingredients) &&
        product.ingredients.length <= 50 &&
        product.ingredients.every(
            (item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 255,
        ) &&
        typeof product.isActive === 'boolean'
    );
};

export const prepareProductPayload = (product) => {
    return {
        name: product.name.trim(),
        categoryId: product.categoryId,
        price: Number(product.price).toFixed(2),
        description: product.description?.trim() || null,
        ingredients: product.ingredients.map((item) => item.trim()),
        isActive: product.isActive,
    };
};
