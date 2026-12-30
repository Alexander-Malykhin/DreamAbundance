import { defineStore, acceptHMRUpdate } from 'pinia';
import { ref, computed } from 'vue';

import {
    getCatalogCategories,
    getCatalogProducts,
    getCatalogProductById,
    getAllCatalogProducts,
} from '@/api/catalog.js';

import {
    normalizeCatalogCategories,
    normalizeCatalogProduct,
    groupCatalogProducts,
} from '@/utils/catalog.js';

export const useCatalogStore = defineStore('catalog', () => {
    const categories = ref([]);
    const products = ref([]);
    const allProducts = ref([]);
    const heroProducts = ref([]);

    const currentProduct = ref(null);

    const selectedCategoryId = ref(null);

    const isCategoriesLoading = ref(false);
    const isProductsLoading = ref(false);
    const isAppending = ref(false);
    const pageTotals = ref({});
    const completeTotals = ref(null);
    const isProductLoading = ref(false);
    const isFullMenuLoading = ref(false);

    const categoriesError = ref(null);
    const productsError = ref(null);
    const productError = ref(null);
    const fullMenuError = ref(null);

    const isInitialized = ref(false);
    const isFullMenuInitialized = ref(false);
    const fullMenuFetchedAt = ref(0);

    const pagination = ref({
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 0,
    });

    let productsRequestId = 0;
    let productRequestId = 0;

    let initializePromise = null;
    let categoriesPromise = null;
    let fullMenuPromise = null;
    const fullMenuCacheDuration = 60_000;

    const isLoading = computed(() => {
        return isCategoriesLoading.value || isProductsLoading.value;
    });

    const filters = computed(() => {
        return normalizeCatalogCategories(categories.value);
    });

    const menuItems = computed(() => {
        return products.value.map((product, index) =>
            normalizeCatalogProduct(product, categories.value, index),
        );
    });

    const heroItems = computed(() => {
        return heroProducts.value
            .filter((product) => product.isActive !== false)
            .map((product, index) => normalizeCatalogProduct(product, categories.value, index));
    });

    const fullMenu = computed(() => {
        return groupCatalogProducts(allProducts.value, categories.value);
    });

    const hasMore = computed(() => {
        return pagination.value.page < pagination.value.totalPages;
    });

    // A partial page cannot tell us which categories are empty.
    function countProducts(items) {
        const totals = { all: 0 };
        for (const product of items) {
            if (product.isActive === false) continue;
            totals.all++;
            totals[product.categoryId] = (totals[product.categoryId] ?? 0) + 1;
        }
        return totals;
    }

    const knownTotals = computed(() => {
        const totals =
            completeTotals.value ??
            (isFullMenuInitialized.value ? countProducts(allProducts.value) : null);
        const result = { ...totals, ...pageTotals.value };
        if (totals) {
            for (const { id } of categories.value) result[id] ??= 0;
        }
        return result;
    });

    const pendingCards = computed(() => {
        if (!isProductsLoading.value || (products.value.length && !isAppending.value)) return 0;
        const { limit, total } = pagination.value;
        if (isAppending.value) return Math.min(limit, Math.max(0, total - products.value.length));
        const count = knownTotals.value[selectedCategoryId.value ?? 'all'];
        return count == null ? null : Math.min(limit, count);
    });

    function loadCategories() {
        if (categoriesPromise) return categoriesPromise;

        isCategoriesLoading.value = true;
        categoriesError.value = null;

        categoriesPromise = (async () => {
            try {
                categories.value = await getCatalogCategories();
                return categories.value;
            } catch (err) {
                categoriesError.value =
                    err.response?.data?.message || 'Не удалось загрузить категории меню';
                return null;
            } finally {
                isCategoriesLoading.value = false;
                categoriesPromise = null;
            }
        })();

        return categoriesPromise;
    }

    async function loadProducts({ append = false, page = 1 } = {}) {
        const requestId = ++productsRequestId;

        isProductsLoading.value = true;
        isAppending.value = append;
        productsError.value = null;

        const params = {
            page,
            limit: pagination.value.limit,
        };

        if (selectedCategoryId.value !== null) {
            params.categoryId = selectedCategoryId.value;
        }

        try {
            const data = await getCatalogProducts(params);

            if (requestId !== productsRequestId) return null;

            if (append) {
                const existingIds = new Set(products.value.map((product) => product.id));

                products.value = [
                    ...products.value,
                    ...data.items.filter((product) => !existingIds.has(product.id)),
                ];
            } else {
                products.value = data.items;
            }

            if (params.categoryId === undefined && page === 1 && !append) {
                heroProducts.value = data.items.filter((product) => product.isActive !== false);
            }

            pagination.value = {
                ...pagination.value,
                ...data.pagination,
            };

            if (
                params.categoryId === undefined &&
                products.value.length === data.pagination.total
            ) {
                completeTotals.value = countProducts(products.value);
                pageTotals.value = {};
                if (isFullMenuInitialized.value) allProducts.value = products.value;
            } else if (Number.isInteger(data.pagination.total)) {
                pageTotals.value[params.categoryId ?? 'all'] = data.pagination.total;
            }

            return data;
        } catch (err) {
            if (requestId !== productsRequestId) return null;

            productsError.value = err.response?.data?.message || 'Не удалось загрузить меню';

            return null;
        } finally {
            if (requestId === productsRequestId) {
                isProductsLoading.value = false;
                isAppending.value = false;
            }
        }
    }

    async function selectCategory(categoryId = null) {
        if (categoryId === selectedCategoryId.value) return;

        selectedCategoryId.value = categoryId;

        products.value = [];

        pagination.value = {
            ...pagination.value,
            page: 1,
            total: 0,
            totalPages: 0,
        };

        return await loadProducts();
    }

    async function loadMore() {
        if (isProductsLoading.value || !hasMore.value) {
            return null;
        }

        return await loadProducts({
            append: true,
            page: pagination.value.page + 1,
        });
    }

    function loadFullMenu({ force = false } = {}) {
        if (fullMenuPromise) return fullMenuPromise;

        const fresh =
            fullMenuFetchedAt.value > 0 &&
            Date.now() - fullMenuFetchedAt.value < fullMenuCacheDuration;
        if (isFullMenuInitialized.value && fresh && !force) {
            return Promise.resolve(allProducts.value);
        }

        isFullMenuLoading.value = true;
        fullMenuError.value = null;

        fullMenuPromise = (async () => {
            try {
                const [items, groups] = await Promise.all([
                    getAllCatalogProducts(),
                    categories.value.length ? Promise.resolve(categories.value) : loadCategories(),
                ]);
                if (groups === null) throw new Error('Categories are unavailable');
                allProducts.value = items;
                completeTotals.value = null;
                pageTotals.value = {};
                isFullMenuInitialized.value = true;
                fullMenuFetchedAt.value = Date.now();
                return items;
            } catch (err) {
                fullMenuError.value =
                    err.response?.data?.message || 'Не удалось загрузить полное меню';
                return null;
            } finally {
                isFullMenuLoading.value = false;
                fullMenuPromise = null;
            }
        })();

        return fullMenuPromise;
    }

    async function loadProduct(id) {
        const requestId = ++productRequestId;

        isProductLoading.value = true;
        productError.value = null;
        currentProduct.value = null;

        try {
            const data = await getCatalogProductById(id);

            if (requestId !== productRequestId) return null;

            currentProduct.value = normalizeCatalogProduct(data, categories.value);

            return currentProduct.value;
        } catch (err) {
            if (requestId !== productRequestId) return null;

            productError.value =
                err.response?.data?.message || 'Не удалось загрузить информацию о товаре';

            return null;
        } finally {
            if (requestId === productRequestId) {
                isProductLoading.value = false;
            }
        }
    }

    function clearCurrentProduct() {
        productRequestId += 1;

        currentProduct.value = null;
        productError.value = null;
        isProductLoading.value = false;
    }

    async function initialize({ force = false } = {}) {
        if (initializePromise) {
            return initializePromise;
        }

        if (isInitialized.value && !force) {
            return true;
        }

        initializePromise = (async () => {
            const [categoriesResult, productsResult] = await Promise.all([
                loadCategories(),
                loadProducts(),
            ]);

            const success = categoriesResult !== null && productsResult !== null;
            // A failed refresh must not discard the prerendered public snapshot.
            if (success) isInitialized.value = true;
            if (force) fullMenuFetchedAt.value = 0;
            return success;
        })();

        try {
            return await initializePromise;
        } finally {
            initializePromise = null;
        }
    }

    return {
        categories,
        products,
        allProducts,
        heroProducts,
        heroItems,
        currentProduct,

        selectedCategoryId,
        pagination,
        filters,
        menuItems,
        knownTotals,
        pendingCards,
        fullMenu,

        isInitialized,
        isFullMenuInitialized,
        fullMenuFetchedAt,

        isLoading,
        isCategoriesLoading,
        isProductsLoading,
        isProductLoading,
        isFullMenuLoading,

        categoriesError,
        productsError,
        productError,
        fullMenuError,

        hasMore,

        loadCategories,
        loadProducts,
        loadProduct,
        loadFullMenu,

        selectCategory,
        loadMore,
        clearCurrentProduct,
        initialize,
    };
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useCatalogStore, import.meta.hot));
}
