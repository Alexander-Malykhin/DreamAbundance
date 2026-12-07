import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useProductsStore } from '@/stores/products.js';
import { useCategoriesStore } from '@/stores/categories.js';
import { useUsersStore } from '@/stores/users.js';
import * as productsApi from '@/api/products.js';
import * as categoriesApi from '@/api/categories.js';
import * as usersApi from '@/api/users.js';
import { apiError, deferred } from './helpers/deferred.js';

vi.mock('@/api/products.js', () => ({
    getProducts: vi.fn(),
    getProductsStats: vi.fn(),
    getProductById: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
}));
vi.mock('@/api/categories.js', () => ({
    getCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
}));
vi.mock('@/api/users.js', () => ({
    getUsers: vi.fn(),
    getUsersStats: vi.fn(),
    getUserById: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
}));

const page = (items, overrides = {}) => ({
    items,
    pagination: {
        page: 1,
        limit: 6,
        total: items.length,
        totalPages: items.length ? 1 : 0,
        ...overrides,
    },
});

beforeEach(() => {
    vi.resetAllMocks();
    setActivePinia(createPinia());
});

describe('Products store', () => {
    it('ignores stale lists and keeps the newest loading state', async () => {
        const old = deferred();
        const fresh = deferred();
        productsApi.getProducts.mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
        const store = useProductsStore();
        const first = store.loadProducts();
        const second = store.setFilters({ search: ' Чай ', isActive: false });
        old.resolve(page([{ id: 1, name: 'Кофе' }]));
        await first;
        expect(store.isLoading).toBe(true);
        fresh.resolve(page([{ id: 2, name: 'Чай' }]));
        await second;
        expect(store.products.map((item) => item.id)).toEqual([2]);
        expect(store.isLoading).toBe(false);
        expect(productsApi.getProducts).toHaveBeenLastCalledWith(
            expect.objectContaining({ search: 'Чай', isActive: false, page: 1 }),
        );
    });

    it('ignores a stale failed detail request after navigating to another product', async () => {
        const old = deferred();
        productsApi.getProductById
            .mockReturnValueOnce(old.promise)
            .mockResolvedValueOnce({ id: 2 });
        const store = useProductsStore();
        const first = store.loadProduct(1);
        await store.loadProduct(2);
        old.reject(apiError(404, 'Не найден'));
        expect(await first).toBe(null);
        expect(store.currentProduct.id).toBe(2);
        expect(store.productError).toBe(null);
        expect(store.isProductLoading).toBe(false);
    });

    it('rejects invalid pagination and resets to page one when filtering', async () => {
        const store = useProductsStore();
        store.pagination = { page: 2, limit: 6, total: 14, totalPages: 3 };
        for (const invalid of [0, -1, 2, 4, 1.5, '1']) await store.setPage(invalid);
        expect(productsApi.getProducts).not.toHaveBeenCalled();
        productsApi.getProducts.mockResolvedValue(page([], { totalPages: 0 }));
        await store.setFilters({ categoryId: 5 });
        expect(productsApi.getProducts).toHaveBeenCalledWith(
            expect.objectContaining({ page: 1, categoryId: 5 }),
        );
        expect(store.hasFilters).toBe(true);
        await store.resetFilters();
        expect(store.hasFilters).toBe(false);
    });

    it('blocks duplicate create submissions and exposes a failed save', async () => {
        const request = deferred();
        productsApi.createProduct.mockReturnValue(request.promise);
        const store = useProductsStore();
        const first = store.createProduct({ name: 'Кофе' });
        expect(await store.createProduct({ name: 'Кофе' })).toBe(null);
        request.reject(apiError(422, 'Выберите категорию'));
        expect(await first).toBe(null);
        expect(productsApi.createProduct).toHaveBeenCalledTimes(1);
        expect(store.createError).toBe('Выберите категорию');
        expect(store.isCreating).toBe(false);
    });

    it('does not overwrite a different product while saving the previous product', async () => {
        const request = deferred();
        productsApi.updateProduct.mockReturnValue(request.promise);
        const store = useProductsStore();
        store.currentProduct = { id: 1, name: 'Первый' };
        store.products = [{ id: 1, name: 'Первый' }];
        const saving = store.updateProduct(1, { name: 'Изменено' });
        store.currentProduct = { id: 2, name: 'Второй' };
        request.resolve({ id: 1, name: 'Изменено' });
        await saving;
        expect(store.currentProduct.id).toBe(2);
        expect(store.products[0].name).toBe('Изменено');
    });

    it('clears deleted product data and invalidates catalog totals', async () => {
        productsApi.deleteProduct.mockResolvedValue();
        const store = useProductsStore();
        store.products = [{ id: 7 }];
        store.currentProduct = { id: 7 };
        store.stats = { all: 7, active: 7, hidden: 0 };
        store.pagination.page = 2;
        expect(await store.deleteProduct(7)).toBe(true);
        expect(store.products).toEqual([]);
        expect(store.currentProduct).toBe(null);
        expect(store.pagination.page).toBe(1);
        expect(store.stats).toBe(null);
    });
});

describe('Categories store', () => {
    it('shares an in-flight load between form and page instead of returning early', async () => {
        const request = deferred();
        categoriesApi.getCategories.mockReturnValue(request.promise);
        const store = useCategoriesStore();
        const first = store.loadCategories();
        const second = store.loadCategories();
        request.resolve([{ id: 1, name: 'Кофе' }]);
        expect(await first).toEqual([{ id: 1, name: 'Кофе' }]);
        expect(await second).toEqual([{ id: 1, name: 'Кофе' }]);
        expect(categoriesApi.getCategories).toHaveBeenCalledTimes(1);
        expect(store.isLoading).toBe(false);
    });

    it('rejects invalid names locally and trims valid names', async () => {
        const store = useCategoriesStore();
        for (const value of ['', '   ', null, 'x'.repeat(256)])
            expect(await store.createCategory(value)).toBe(false);
        expect(categoriesApi.createCategory).not.toHaveBeenCalled();
        categoriesApi.createCategory.mockResolvedValue({ id: 1, name: 'Чай' });
        expect(await store.createCategory('  Чай  ')).toBe(true);
        expect(categoriesApi.createCategory).toHaveBeenCalledWith({ name: 'Чай' });
        expect(store.total).toBe(1);
        store.search = ' ЧАЙ ';
        expect(store.filteredCategories).toHaveLength(1);
    });

    it('keeps a category when the server refuses deletion of a populated section', async () => {
        categoriesApi.deleteCategory.mockRejectedValue(apiError(409));
        const store = useCategoriesStore();
        store.categories = [{ id: 2, name: 'Кофе' }];
        expect(await store.deleteCategory(2)).toBe(false);
        expect(store.total).toBe(1);
        expect(store.deleteErrorStatus).toBe(409);
        expect(store.deleteError).toContain('Сначала перенесите товары');
        expect(store.isBusy).toBe(false);
    });

    it('does not mutate the category on name conflict and can retry', async () => {
        categoriesApi.updateCategory
            .mockRejectedValueOnce(apiError(409))
            .mockResolvedValueOnce({ id: 2, name: 'Авторский кофе' });
        const store = useCategoriesStore();
        store.categories = [{ id: 2, name: 'Кофе' }];
        expect(await store.updateCategory(2, 'Чай')).toBe(false);
        expect(store.categories[0].name).toBe('Кофе');
        expect(store.updateErrorStatus).toBe(409);
        expect(await store.updateCategory(2, 'Авторский кофе')).toBe(true);
        expect(store.categories[0].name).toBe('Авторский кофе');
        expect(store.updateError).toBe(null);
    });
});

describe('Users store', () => {
    it('ignores stale search results', async () => {
        const request = deferred();
        usersApi.getUsers
            .mockReturnValueOnce(request.promise)
            .mockResolvedValueOnce(page([{ id: 2 }]));
        const store = useUsersStore();
        const first = store.loadUsers();
        await store.setFilters({ search: 'Новый', isActive: false });
        request.resolve(page([{ id: 1 }]));
        await first;
        expect(store.users).toEqual([{ id: 2 }]);
        expect(usersApi.getUsers).toHaveBeenLastCalledWith(
            expect.objectContaining({ search: 'Новый', isActive: false }),
        );
    });

    it('loads administrator totals in one aggregated request', async () => {
        const store = useUsersStore();
        usersApi.getUsersStats.mockResolvedValue({ total: 9, active: 7, inactive: 2 });
        await store.loadStats();
        expect(store.stats).toEqual({ total: 9, active: 7, inactive: 2 });
        expect(usersApi.getUsersStats).toHaveBeenCalledTimes(1);
        expect(usersApi.getUsers).not.toHaveBeenCalled();
    });

    it('uses the post-mutation totals even when an older statistics request finishes later', async () => {
        const firstResponse = deferred();
        usersApi.getUsersStats
            .mockReturnValueOnce(firstResponse.promise)
            .mockResolvedValueOnce({ total: 4, active: 3, inactive: 1 });
        const store = useUsersStore();
        const old = store.loadStats();
        await store.loadStats();
        firstResponse.resolve({ total: 3, active: 2, inactive: 1 });
        await old;
        expect(store.stats).toEqual({ total: 4, active: 3, inactive: 1 });
        expect(store.isStatsLoading).toBe(false);
    });

    it('moves to the previous page after deleting the last item on a page', async () => {
        const store = useUsersStore();
        store.users = [{ id: 11 }];
        store.pagination = { page: 2, limit: 10, total: 11, totalPages: 2 };
        usersApi.deleteUser.mockResolvedValue();
        usersApi.getUsers.mockResolvedValue(
            page([{ id: 1 }], { limit: 10, total: 10, totalPages: 1 }),
        );
        expect(await store.deleteUser(11)).toBe(true);
        expect(usersApi.getUsers).toHaveBeenCalledWith({ page: 1, limit: 10 });
        expect(store.pagination.page).toBe(1);
    });

    it('preserves server-side self/last-admin protection errors', async () => {
        const store = useUsersStore();
        usersApi.deleteUser.mockRejectedValue(
            apiError(409, 'Нельзя удалить последнего администратора'),
        );
        expect(await store.deleteUser(1)).toBe(false);
        expect(store.deleteErrorStatus).toBe(409);
        expect(store.deleteError).toContain('последнего администратора');
        expect(usersApi.getUsers).not.toHaveBeenCalled();
        expect(store.isMutating).toBe(false);
    });

    it('does not recreate a user after a successful POST and a failed list refresh', async () => {
        const store = useUsersStore();
        usersApi.createUser.mockResolvedValue({ id: 3, name: 'Новый' });
        usersApi.getUsers.mockRejectedValue(new Error('offline'));
        expect(await store.createUser({ name: 'Новый' })).toEqual({ id: 3, name: 'Новый' });
        expect(store.createError).toBe(null);
        expect(store.error).toBeTruthy();
        expect(usersApi.createUser).toHaveBeenCalledTimes(1);
    });
});
