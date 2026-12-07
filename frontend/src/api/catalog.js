import axios from 'axios';

const catalogApi = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',

    timeout: 10000,

    headers: {
        Accept: 'application/json',
    },
});

function getRequestConfig(options = {}) {
    return options.baseURL ? { baseURL: options.baseURL } : {};
}

export async function getCatalogCategories(options = {}) {
    const { data } = await catalogApi.get('/catalog/categories', getRequestConfig(options));

    return data;
}

export async function getCatalogProducts(params = {}, options = {}) {
    const { data } = await catalogApi.get('/catalog/products', {
        ...getRequestConfig(options),
        params,
    });

    return data;
}

export async function getCatalogProductById(id, options = {}) {
    const { data } = await catalogApi.get(`/catalog/products/${id}`, getRequestConfig(options));

    return data;
}

export async function getAllCatalogProducts(options = {}) {
    const limit = 100;

    const firstPage = await getCatalogProducts(
        {
            page: 1,
            limit,
        },
        options,
    );

    const products = [...firstPage.items];

    for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
        const response = await getCatalogProducts(
            {
                page,
                limit,
            },
            options,
        );

        products.push(...response.items);
    }

    return [...new Map(products.map((product) => [product.id, product])).values()];
}
