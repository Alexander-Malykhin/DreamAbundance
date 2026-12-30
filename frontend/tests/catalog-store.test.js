import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useCatalogStore } from '@/stores/catalog.js';
import * as api from '@/api/catalog.js';
import {
    catalogCategories,
    catalogProducts,
    configureCatalogMocks,
    createCatalogResponse,
} from './helpers/mockCatalog.js';

vi.mock('@/api/catalog.js', () => ({
    getCatalogCategories: vi.fn(),
    getCatalogProducts: vi.fn(),
    getCatalogProductById: vi.fn(),
    getAllCatalogProducts: vi.fn(),
}));
const deferred = () => {
    let resolve;
    let reject;
    const promise = new Promise((ok, fail) => {
        resolve = ok;
        reject = fail;
    });
    return { promise, resolve, reject };
};

beforeEach(() => {
    setActivePinia(createPinia());
    configureCatalogMocks(api);
});

describe('Public catalog store', () => {
    it('deduplicates concurrent initialization', async () => {
        const store = useCatalogStore();
        await Promise.all([store.initialize(), store.initialize()]);
        expect(api.getCatalogCategories).toHaveBeenCalledTimes(1);
        expect(api.getCatalogProducts).toHaveBeenCalledTimes(1);
        expect(store.isInitialized).toBe(true);
    });

    it('refreshes a hydrated full menu once and reuses a fresh result', async () => {
        const store = useCatalogStore();
        store.$patch({
            categories: catalogCategories,
            allProducts: catalogProducts,
            isInitialized: true,
            isFullMenuInitialized: true,
            fullMenuFetchedAt: 0,
        });
        const first = store.loadFullMenu();
        const second = store.loadFullMenu();
        const [firstResult, secondResult] = await Promise.all([first, second]);
        expect(firstResult).toEqual(secondResult);
        await store.loadFullMenu();
        expect(api.getAllCatalogProducts).toHaveBeenCalledTimes(1);
        store.fullMenuFetchedAt = Date.now() - 61_000;
        await store.loadFullMenu();
        expect(api.getAllCatalogProducts).toHaveBeenCalledTimes(2);
    });

    it('keeps the snapshot visible after a failed background refresh', async () => {
        const store = useCatalogStore();
        store.$patch({
            categories: catalogCategories,
            products: catalogProducts,
            allProducts: catalogProducts,
            isInitialized: true,
            isFullMenuInitialized: true,
        });
        api.getCatalogProducts.mockRejectedValue(new Error('offline'));
        expect(await store.initialize({ force: true })).toBe(false);
        expect(store.isInitialized).toBe(true);
        expect(store.products).toHaveLength(5);
        api.getAllCatalogProducts.mockRejectedValue(new Error('offline'));
        expect(await store.loadFullMenu()).toBeNull();
        expect(store.fullMenu).toHaveLength(4);
        expect(store.fullMenuError).toBe('Не удалось загрузить полное меню');
        expect(store.isFullMenuLoading).toBe(false);
    });

    it('limits hydrated counts to one page and prefers newer category totals', async () => {
        const store = useCatalogStore();
        store.$patch({
            categories: catalogCategories,
            allProducts: Array.from({ length: 19 }, (_, id) => ({ id, categoryId: 2 })),
            isFullMenuInitialized: true,
        });
        const request = store.selectCategory(2);
        expect(store.pendingCards).toBe(12);
        await request;
        expect(store.knownTotals[2]).toBe(2);
        await store.selectCategory(1);
        const next = store.selectCategory(2);
        expect(store.pendingCards).toBe(2);
        await next;
        expect(store.pendingCards).toBe(0);
    });

    it('does not replace the new category with an older delayed response', async () => {
        const store = useCatalogStore();
        const old = deferred();
        api.getCatalogProducts.mockReturnValueOnce(old.promise);
        const oldRequest = store.selectCategory(1);
        await store.selectCategory(2);
        old.resolve(createCatalogResponse({ categoryId: 1 }));
        await oldRequest;
        expect(store.products.map((item) => item.id)).toEqual([2, 3]);
        expect(store.selectedCategoryId).toBe(2);
        expect(store.isProductsLoading).toBe(false);
    });

    it('does not resurrect a product after its dialog has closed', async () => {
        const store = useCatalogStore();
        const old = deferred();
        api.getCatalogProductById.mockReturnValueOnce(old.promise);
        const pending = store.loadProduct(1);
        store.clearCurrentProduct();
        old.resolve(catalogProducts[0]);
        await pending;
        expect(store.currentProduct).toBeNull();
        expect(store.isProductLoading).toBe(false);
    });

    it('appends pages without duplicate products and does not request beyond the last page', async () => {
        const store = useCatalogStore();
        store.$patch({
            products: [catalogProducts[0]],
            pagination: { page: 1, limit: 1, total: 2, totalPages: 2 },
        });
        api.getCatalogProducts.mockResolvedValueOnce({
            items: [catalogProducts[0], catalogProducts[1]],
            pagination: { page: 2, limit: 1, total: 2, totalPages: 2 },
        });
        await store.loadMore();
        await store.loadMore();
        expect(store.products.map((item) => item.id)).toEqual([1, 2]);
        expect(api.getCatalogProducts).toHaveBeenCalledTimes(1);
        expect(store.hasMore).toBe(false);
    });
    it('keeps hero products independent from menu category filters and refreshes the unfiltered first page', async () => {
        const store = useCatalogStore();
        await store.initialize();
        expect(store.heroItems.map((item) => item.id)).toEqual([1, 2, 3, 4, 5]);
        await store.selectCategory(2);
        expect(store.heroItems.map((item) => item.id)).toEqual([1, 2, 3, 4, 5]);
        api.getCatalogProducts.mockResolvedValueOnce({
            items: [catalogProducts[4]],
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
        });
        await store.selectCategory(null);
        expect(store.heroItems.map((item) => item.id)).toEqual([5]);
    });
});
