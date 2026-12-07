// Only public catalog fields are allowed into HTML or build snapshots.
export function createCatalogSnapshot(input) {
    if (!Array.isArray(input?.categories) || !Array.isArray(input?.products)) {
        throw new Error('Catalog snapshot must contain categories and products arrays');
    }

    const categories = input.categories.map((category) => {
        if (!Number.isSafeInteger(category.id) || category.id < 1 || !category.name?.trim()) {
            throw new Error('Invalid catalog category');
        }
        return { id: category.id, name: String(category.name) };
    });
    const products = input.products
        .filter((item) => item.isActive !== false)
        .map((product) => {
            if (
                !Number.isSafeInteger(product.id) ||
                product.id < 1 ||
                !Number.isSafeInteger(product.categoryId) ||
                !product.name?.trim() ||
                !Number.isFinite(Number(product.price)) ||
                Number(product.price) < 0
            ) {
                throw new Error('Invalid catalog product');
            }
            const category = categories.find((item) => item.id === product.categoryId);
            if (!category) throw new Error(`Unknown category for product ${product.id}`);

            const images = (product.images ?? []).map((image) => {
                if (
                    typeof image.path !== 'string' ||
                    !/^\/uploads\/products\/[\w-]+\.(?:webp|png|jpe?g)$/i.test(image.path)
                ) {
                    throw new Error(`Invalid image path for product ${product.id}`);
                }
                return {
                    id: image.id,
                    path: image.path,
                    isMain: Boolean(image.isMain),
                    sort: Number.isInteger(image.sort) && image.sort > 0 ? image.sort : 1,
                };
            });

            return {
                id: product.id,
                categoryId: product.categoryId,
                category,
                name: String(product.name),
                description: String(product.description ?? ''),
                ingredients: (product.ingredients ?? []).map(String),
                price: String(product.price),
                isActive: true,
                images,
            };
        });

    if (
        new Set(categories.map((item) => item.id)).size !== categories.length ||
        new Set(products.map((item) => item.id)).size !== products.length
    ) {
        throw new Error('Catalog snapshot contains duplicate IDs');
    }

    return {
        version: 1,
        capturedAt: input.capturedAt ?? new Date().toISOString(),
        categories,
        products,
    };
}

export function serializePublicState(state) {
    return JSON.stringify(state)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}
