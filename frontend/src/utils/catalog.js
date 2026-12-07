const accents = ['pink', 'mint', 'mango', 'coffee'];

const priceFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

export function formatCatalogPrice(price) {
    if (price === null || price === undefined || price === '') {
        return 'Уточняйте в кафе';
    }

    const value = Number(price);

    if (!Number.isFinite(value) || value < 0) {
        return 'Уточняйте в кафе';
    }

    return priceFormatter.format(value);
}

export function getCatalogProductImage(product) {
    const images = product.images ?? [];

    const image = images.find((item) => item.isMain) ?? images[0];

    return image?.path ?? null;
}

export function normalizeCatalogProduct(product, categories = [], index = 0) {
    const category = product.category ?? categories.find((item) => item.id === product.categoryId);

    return {
        id: product.id,
        name: product.name,

        category: product.categoryId,
        categoryId: product.categoryId,
        categoryLabel: category?.name ?? 'Меню',

        accent: accents[index % accents.length],

        price: formatCatalogPrice(product.price),
        rawPrice: product.price,

        description: product.description ?? '',
        note: product.description ?? '',
        ingredients: product.ingredients ?? [],

        image: getCatalogProductImage(product),
        images: product.images ?? [],

        alt: product.name,
        isCatalogProduct: true,
    };
}

export function normalizeCatalogCategories(categories = []) {
    return [
        {
            id: 'all',
            label: 'Всё меню',
        },
        ...categories.map((category) => ({
            id: category.id,
            label: category.name,
        })),
    ];
}

export function groupCatalogProducts(products, categories) {
    const groups = new Map(
        categories.map((category) => [
            category.id,
            {
                id: category.id,
                title: category.name,
                items: [],
            },
        ]),
    );

    for (const product of products) {
        if (!groups.has(product.categoryId)) {
            groups.set(product.categoryId, {
                id: product.categoryId,
                title: product.category?.name || 'Другие товары',
                items: [],
            });
        }
        groups.get(product.categoryId).items.push({
            id: product.id,
            name: product.name,
            price: formatCatalogPrice(product.price),
        });
    }

    return [...groups.values()].filter((group) => group.items.length > 0);
}
