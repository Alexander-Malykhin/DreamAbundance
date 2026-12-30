import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { nextTick } from 'vue';
import ProductsPage from '@/pages/admin/ProductsPage.vue';
import UsersList from '@/components/admin/users/UsersList.vue';
import Menu from '@/components/menu/Menu.vue';
import MenuCard from '@/components/menu/MenuCard.vue';
import MenuCardSkeleton from '@/components/menu/MenuCardSkeleton.vue';
import MenuProductModal from '@/components/menu/MenuProductModal.vue';
import AdminListSkeleton from '@/components/admin/AdminListSkeleton.vue';
import BaseSkeleton from '@/ui/BaseSkeleton.vue';
import { useProductsStore } from '@/stores/products.js';
import { useCatalogStore } from '@/stores/catalog.js';
import * as productsApi from '@/api/products.js';
import * as categoriesApi from '@/api/categories.js';
import * as catalogApi from '@/api/catalog.js';
import { deferred } from './helpers/deferred.js';
import {
    configureCatalogMocks,
    catalogProducts,
    createCatalogResponse,
} from './helpers/mockCatalog.js';
import { installDialogMethods } from './helpers/dialog.js';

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
vi.mock('@/api/catalog.js', () => ({
    getCatalogCategories: vi.fn(),
    getCatalogProducts: vi.fn(),
    getCatalogProductById: vi.fn(),
    getAllCatalogProducts: vi.fn(),
}));

let pinia;
beforeEach(() => {
    vi.restoreAllMocks();
    vi.resetAllMocks();
    pinia = createPinia();
    setActivePinia(pinia);
    configureCatalogMocks(catalogApi);
    productsApi.getProductsStats.mockResolvedValue({ all: 1, active: 1, hidden: 0 });
    categoriesApi.getCategories.mockResolvedValue([]);
    installDialogMethods();
});

const pagination = { page: 1, limit: 6, total: 1, totalPages: 1 };
const product = {
    id: 1,
    name: 'Чай с мятой',
    price: '250',
    description: 'Свежая мята',
    category: { name: 'Чай' },
    images: [],
    isActive: true,
};

async function mountProductsPage() {
    const empty = { template: '<div />' };
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/', component: empty },
            { path: '/admin/products/create', name: 'admin-product-create', component: empty },
            { path: '/admin/products/:id/edit', name: 'admin-product-edit', component: empty },
        ],
    });
    await router.push('/');
    return mount(ProductsPage, { global: { plugins: [pinia, router] } });
}

describe('Loading state transitions', () => {
    it('replaces initial admin skeletons with data and preserves that data during refresh and errors', async () => {
        const first = deferred();
        productsApi.getProducts.mockReturnValueOnce(first.promise);
        const wrapper = await mountProductsPage();
        await nextTick();
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(true);
        expect(wrapper.text()).not.toContain('Пока нет товаров');

        first.resolve({ items: [product], pagination });
        await flushPromises();
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(false);
        expect(wrapper.text()).toContain(product.name);

        const refresh = deferred();
        productsApi.getProducts.mockReturnValueOnce(refresh.promise);
        const loading = useProductsStore().loadProducts();
        await nextTick();
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(false);
        expect(wrapper.text()).toContain(product.name);
        expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true);

        refresh.reject(new Error('Offline'));
        await loading;
        await nextTick();
        expect(wrapper.get('[role="alert"]').text()).toContain('Не удалось загрузить товары');
        expect(wrapper.text()).toContain(product.name);
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(false);
    });

    it('shows an empty state after an empty response and removes the initial skeleton', async () => {
        const response = deferred();
        productsApi.getProducts.mockReturnValueOnce(response.promise);
        const wrapper = await mountProductsPage();
        await nextTick();
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(true);
        response.resolve({ items: [], pagination: { ...pagination, total: 0, totalPages: 0 } });
        await flushPromises();
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(false);
        expect(wrapper.text()).toContain('Пока нет товаров');
    });

    it('keeps existing users visible during a background request and failed refresh', async () => {
        const user = { id: 1, name: 'Администратор', email: 'admin@example.test', isActive: true };
        const wrapper = mount(UsersList, { props: { users: [user], isLoading: true } });
        expect(wrapper.findComponent(AdminListSkeleton).exists()).toBe(false);
        expect(wrapper.text()).toContain(user.email);
        await wrapper.setProps({ isLoading: false, error: 'Ошибка обновления' });
        expect(wrapper.get('[role="alert"]').text()).toContain('Ошибка обновления');
        expect(wrapper.text()).toContain(user.email);
    });

    it('does not guess the catalog size on a cold load or flash placeholders on refresh', async () => {
        const response = deferred();
        catalogApi.getCatalogProducts.mockReturnValueOnce(response.promise);
        const wrapper = mount(Menu, { global: { plugins: [pinia] } });
        await nextTick();
        expect(wrapper.findAllComponents(MenuCardSkeleton)).toHaveLength(0);
        expect(wrapper.find('.menu-progress').exists()).toBe(true);
        expect(wrapper.get('#menu-track').attributes('aria-busy')).toBe('true');
        response.resolve({ items: catalogProducts, pagination: { page: 1, totalPages: 1 } });
        await flushPromises();
        expect(wrapper.findAllComponents(MenuCardSkeleton)).toHaveLength(0);
        expect(wrapper.findAllComponents(MenuCard)).toHaveLength(catalogProducts.length);

        const refresh = deferred();
        catalogApi.getCatalogProducts.mockReturnValueOnce(refresh.promise);
        const loading = useCatalogStore().loadProducts();
        await nextTick();
        expect(wrapper.findAllComponents(MenuCardSkeleton)).toHaveLength(0);
        expect(wrapper.text()).toContain(catalogProducts[0].name);
        refresh.reject(new Error('Offline'));
        await loading;
        await nextTick();
        expect(wrapper.text()).toContain(catalogProducts[0].name);
        expect(wrapper.get('[role="alert"]').text()).toContain('Не удалось обновить меню');
    });

    it('matches each filter and drops obsolete placeholders even with reversed responses', async () => {
        const wrapper = mount(Menu, { global: { plugins: [pinia] } });
        await flushPromises();
        const store = useCatalogStore();
        const placeholders = () => wrapper.findAllComponents(MenuCardSkeleton).length;
        const first = deferred();
        const second = deferred();
        const all = deferred();
        catalogApi.getCatalogProducts
            .mockReturnValueOnce(first.promise)
            .mockReturnValueOnce(second.promise)
            .mockReturnValueOnce(all.promise);
        const old = store.selectCategory(2);
        await nextTick();
        expect(placeholders()).toBe(2);
        const current = store.selectCategory(1);
        await nextTick();
        expect(placeholders()).toBe(1);
        second.resolve(createCatalogResponse({ categoryId: 1 }));
        await current;
        first.resolve(createCatalogResponse({ categoryId: 2 }));
        await old;
        expect(placeholders()).toBe(0);
        expect(wrapper.findAllComponents(MenuCard)).toHaveLength(1);
        const unfiltered = store.selectCategory(null);
        await nextTick();
        expect(placeholders()).toBe(catalogProducts.length);
        all.resolve(createCatalogResponse());
        await unfiltered;
    });

    it('reserves no cards for a known empty category', async () => {
        catalogApi.getCatalogProducts.mockResolvedValueOnce({
            items: [catalogProducts[0]],
            pagination: { page: 1, total: 1, totalPages: 1 },
        });
        const wrapper = mount(Menu, { global: { plugins: [pinia] } });
        await flushPromises();
        const empty = deferred();
        catalogApi.getCatalogProducts.mockReturnValueOnce(empty.promise);
        const request = useCatalogStore().selectCategory(4);
        await nextTick();
        expect(wrapper.findAllComponents(MenuCardSkeleton)).toHaveLength(0);
        expect(wrapper.find('.menu-progress').exists()).toBe(false);
        empty.resolve({ items: [], pagination: { page: 1, total: 0, totalPages: 0 } });
        await request;
        expect(wrapper.text()).toContain('В этой категории пока нет товаров');
    });

    it('only appends placeholders for the remaining rows of the last page', async () => {
        const store = useCatalogStore();
        store.pagination.limit = 3;
        const wrapper = mount(Menu, { global: { plugins: [pinia] } });
        await flushPromises();
        const page = deferred();
        catalogApi.getCatalogProducts.mockReturnValueOnce(page.promise);
        const request = store.loadMore();
        await nextTick();
        expect(wrapper.findAllComponents(MenuCard)).toHaveLength(3);
        expect(wrapper.findAllComponents(MenuCardSkeleton)).toHaveLength(2);
        page.resolve(createCatalogResponse({ page: 2, limit: 3 }));
        await request;
        await nextTick();
        expect(wrapper.findAllComponents(MenuCardSkeleton)).toHaveLength(0);
        expect(wrapper.findAllComponents(MenuCard)).toHaveLength(5);
    });

    it('ends a photo skeleton on load or error and starts it for a different source', async () => {
        const item = { ...product, image: '/one.webp', categoryLabel: 'Чай' };
        const wrapper = mount(MenuCard, { props: { item } });
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(true);
        await wrapper.get('img').trigger('load');
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(false);
        await wrapper.setProps({ item: { ...item, image: '/two.webp' } });
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(true);
        await wrapper.get('img').trigger('error');
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(false);
        expect(wrapper.find('img').exists()).toBe(false);
        expect(wrapper.text()).toContain(product.name);
        await wrapper.setProps({ item });
        await wrapper.setProps({ item: { ...item, image: '/two.webp' } });
        expect(wrapper.get('img').attributes('src')).toBe('/two.webp');
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(true);
        await wrapper.get('img').trigger('load');
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(false);
    });

    it('does not leave a skeleton over an image loaded before hydration', async () => {
        vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
        vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(440);
        const wrapper = mount(MenuCard, { props: { item: { ...product, image: '/cached.webp' } } });
        await nextTick();
        expect(wrapper.findComponent(BaseSkeleton).exists()).toBe(false);
        expect(wrapper.find('img').exists()).toBe(true);
    });

    it('keeps known product details readable while the detail request is pending or fails', async () => {
        const response = deferred();
        catalogApi.getCatalogProductById.mockReturnValueOnce(response.promise);
        const wrapper = mount(MenuProductModal, {
            props: { item: product },
            global: { plugins: [pinia], stubs: { teleport: true } },
        });
        await nextTick();
        expect(wrapper.text()).toContain(product.description);
        expect(wrapper.text()).toContain('Обновление информации о товаре');
        response.reject(new Error('Offline'));
        await flushPromises();
        expect(wrapper.get('[role="alert"]').text()).toContain('Не удалось обновить');
        expect(wrapper.text()).toContain(product.description);
    });
});
