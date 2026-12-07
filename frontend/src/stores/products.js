import { defineStore, acceptHMRUpdate } from 'pinia';
import { ref, computed } from 'vue';

import {
    getProducts,
    getProductsStats,
    getProductById,
    createProduct as createProductRequest,
    updateProduct as updateProductRequest,
    deleteProduct as deleteProductRequest,
} from '@/api/products.js';
export const useProductsStore = defineStore('products', () => {
    const products = ref([]);
    const currentProduct = ref(null);
    const stats = ref(null);

    const isLoading = ref(false);
    const isStatsLoading = ref(false);
    const isProductLoading = ref(false);
    const isCreating = ref(false);
    const isUpdating = ref(false);

    const error = ref(null);
    const statsError = ref(null);
    const productError = ref(null);
    const createError = ref(null);
    const updateError = ref(null);

    const isDeleting = ref(false);
    const deleteError = ref(null);

    const pagination = ref({
        page: 1,
        limit: 6,
        total: 0,
        totalPages: 0,
    });

    const filters = ref({
        search: '',
        categoryId: null,
        isActive: null,
        sortBy: 'createdAt',
        sortOrder: 'desc',
    });

    const isEmpty = computed(() => products.value.length === 0);

    const hasFilters = computed(() => {
        return Boolean(
            filters.value.search.trim() ||
            filters.value.categoryId !== null ||
            filters.value.isActive !== null ||
            filters.value.sortBy !== 'createdAt' ||
            filters.value.sortOrder !== 'desc',
        );
    });

    let requestId = 0;
    let productRequestId = 0;
    let statsRequestId = 0;

    async function loadProducts() {
        const currentRequestId = ++requestId;

        isLoading.value = true;
        error.value = null;

        try {
            const response = await getProducts({
                page: pagination.value.page,
                limit: pagination.value.limit,
                search: filters.value.search.trim() || undefined,
                categoryId: filters.value.categoryId ?? undefined,
                isActive: filters.value.isActive ?? undefined,
                sortBy: filters.value.sortBy,
                sortOrder: filters.value.sortOrder,
            });

            if (currentRequestId !== requestId) return;

            products.value = response.items;
            pagination.value = response.pagination;
        } catch (err) {
            if (currentRequestId !== requestId) return;

            error.value = err.response?.data?.message || 'Не удалось загрузить товары';
        } finally {
            if (currentRequestId === requestId) {
                isLoading.value = false;
            }
        }
    }

    async function loadStats() {
        const requestId = ++statsRequestId;
        isStatsLoading.value = true;
        statsError.value = null;

        try {
            const response = await getProductsStats();
            if (requestId !== statsRequestId) return null;
            stats.value = response;
            return response;
        } catch (err) {
            if (requestId !== statsRequestId) return null;
            statsError.value =
                err.response?.data?.message || 'Не удалось загрузить статистику товаров';
            return null;
        } finally {
            if (requestId === statsRequestId) isStatsLoading.value = false;
        }
    }

    async function loadProduct(id) {
        const currentRequestId = ++productRequestId;

        isProductLoading.value = true;
        productError.value = null;
        currentProduct.value = null;

        try {
            const response = await getProductById(id);

            if (currentRequestId !== productRequestId) {
                return null;
            }

            currentProduct.value = response;

            return response;
        } catch (err) {
            if (currentRequestId !== productRequestId) {
                return null;
            }

            productError.value = err.response?.data?.message || 'Не удалось загрузить товар';

            return null;
        } finally {
            if (currentRequestId === productRequestId) {
                isProductLoading.value = false;
            }
        }
    }

    async function createProduct(product) {
        if (isCreating.value) return null;

        isCreating.value = true;
        createError.value = null;

        try {
            return await createProductRequest(product);
        } catch (err) {
            createError.value = err.response?.data?.message || 'Не удалось создать товар';

            return null;
        } finally {
            isCreating.value = false;
        }
    }

    async function updateProduct(id, product) {
        if (isUpdating.value) return null;

        isUpdating.value = true;
        updateError.value = null;

        try {
            const updatedProduct = await updateProductRequest(id, product);

            if (currentProduct.value?.id === id) {
                currentProduct.value = updatedProduct;
            }

            const index = products.value.findIndex((item) => item.id === updatedProduct.id);

            if (index !== -1) {
                products.value[index] = updatedProduct;
            }

            return updatedProduct;
        } catch (err) {
            updateError.value = err.response?.data?.message || 'Не удалось сохранить изменения';

            return null;
        } finally {
            isUpdating.value = false;
        }
    }

    async function setPage(page) {
        if (
            !Number.isInteger(page) ||
            page < 1 ||
            page > pagination.value.totalPages ||
            page === pagination.value.page
        ) {
            return;
        }

        pagination.value.page = page;

        await loadProducts();
    }

    async function setFilters(newFilters) {
        Object.assign(filters.value, newFilters);

        pagination.value.page = 1;

        await loadProducts();
    }

    async function resetFilters() {
        filters.value = {
            search: '',
            categoryId: null,
            isActive: null,
            sortBy: 'createdAt',
            sortOrder: 'desc',
        };

        pagination.value.page = 1;

        await loadProducts();
    }

    async function refreshProducts() {
        await Promise.all([loadProducts(), loadStats()]);
    }

    async function deleteProduct(id) {
        if (isDeleting.value) return false;

        isDeleting.value = true;
        deleteError.value = null;

        try {
            await deleteProductRequest(id);

            products.value = products.value.filter((product) => product.id !== id);

            if (currentProduct.value?.id === id) {
                currentProduct.value = null;
            }

            pagination.value.page = 1;
            stats.value = null;

            return true;
        } catch (err) {
            deleteError.value = err.response?.data?.message || 'Не удалось удалить товар';

            return false;
        } finally {
            isDeleting.value = false;
        }
    }

    return {
        products,
        currentProduct,
        stats,
        pagination,
        filters,

        isLoading,
        isStatsLoading,
        isProductLoading,
        isCreating,
        isUpdating,

        error,
        statsError,
        productError,
        createError,
        updateError,

        isEmpty,
        hasFilters,

        loadProducts,
        loadStats,
        loadProduct,
        createProduct,
        updateProduct,

        setPage,
        setFilters,
        resetFilters,
        refreshProducts,

        isDeleting,
        deleteError,
        deleteProduct,
    };
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useProductsStore, import.meta.hot));
}
