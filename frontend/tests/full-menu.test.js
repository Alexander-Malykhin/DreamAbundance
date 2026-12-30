import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';

import FullMenu from '@/components/menu/FullMenu.vue';
import * as catalogApi from '@/api/catalog.js';

import { useCatalogStore } from '@/stores/catalog.js';

import { mountWithPinia } from './helpers/mountWithPinia.js';
import { deferred } from './helpers/deferred.js';

import {
    configureCatalogMocks,
    catalogProducts,
    catalogCategories,
} from './helpers/mockCatalog.js';

vi.mock('@/api/catalog.js', () => ({
    getCatalogCategories: vi.fn(),
    getCatalogProducts: vi.fn(),
    getCatalogProductById: vi.fn(),
    getAllCatalogProducts: vi.fn(),
}));

describe('Full menu disclosure', () => {
    let wrapper;

    beforeEach(() => {
        configureCatalogMocks(catalogApi);
    });

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;

        vi.restoreAllMocks();
    });

    it('renders only the real catalog snapshot in semantic markup', async () => {
        wrapper = mountWithPinia(FullMenu);
        expect(wrapper.findAll('dt')).toHaveLength(0);
        const store = useCatalogStore();
        store.$patch({
            categories: catalogCategories,
            allProducts: catalogProducts,
            isFullMenuInitialized: true,
        });
        await flushPromises();
        expect(wrapper.findAll('dt')).toHaveLength(catalogProducts.length);
        expect(wrapper.findAll('dd')).toHaveLength(catalogProducts.length);
        expect(wrapper.text()).not.toContain('109 / 139');
        expect(wrapper.get('summary').attributes('aria-expanded')).toBe('false');
    });

    it('opens and closes with native details toggle', async () => {
        wrapper = mountWithPinia(FullMenu);

        const store = useCatalogStore();

        await store.initialize();

        const details = wrapper.get('details');

        details.element.open = true;

        await details.trigger('toggle');

        await flushPromises();

        expect(wrapper.get('summary').attributes('aria-expanded')).toBe('true');

        expect(wrapper.get('summary').text()).toContain('Свернуть меню');

        details.element.open = false;

        await details.trigger('toggle');

        await flushPromises();

        expect(wrapper.get('summary').attributes('aria-expanded')).toBe('false');

        expect(wrapper.get('summary').text()).toContain('Посмотреть полное меню');
    });

    it('allocates exactly the known rows per nonempty group while loading', async () => {
        wrapper = mountWithPinia(FullMenu);
        const store = useCatalogStore();
        await store.initialize();
        const pending = deferred();
        catalogApi.getAllCatalogProducts.mockReturnValueOnce(pending.promise);
        const details = wrapper.get('details');
        details.element.open = true;
        await details.trigger('toggle');
        const groups = wrapper.findAll('[role="status"] > div[aria-hidden="true"]');
        expect(groups.map((group) => group.findAll(':scope > div.flex').length)).toEqual([
            1, 2, 1, 1,
        ]);
        pending.resolve(catalogProducts);
        await flushPromises();
        expect(wrapper.find('[role="status"]').exists()).toBe(false);
        expect(wrapper.findAll('dt')).toHaveLength(catalogProducts.length);
    });

    it('loads all products after opening the full menu', async () => {
        wrapper = mountWithPinia(FullMenu);

        const store = useCatalogStore();

        await store.initialize();

        const details = wrapper.get('details');

        details.element.open = true;

        await details.trigger('toggle');

        await flushPromises();

        expect(catalogApi.getAllCatalogProducts).toHaveBeenCalledTimes(1);

        expect(wrapper.findAll('dt')).toHaveLength(catalogProducts.length);

        expect(wrapper.findAll('dd')).toHaveLength(catalogProducts.length);

        expect(wrapper.text()).toContain('Бабл ти «Пикми»');
        expect(wrapper.text()).toContain('Мохито');
        expect(wrapper.text()).toContain('Чизкейк');
    });

    it('does not reload an already initialized full menu', async () => {
        wrapper = mountWithPinia(FullMenu);

        const store = useCatalogStore();

        await store.initialize();

        await store.loadFullMenu();

        const details = wrapper.get('details');

        details.element.open = true;

        await details.trigger('toggle');

        details.element.open = false;

        await details.trigger('toggle');

        details.element.open = true;

        await details.trigger('toggle');

        await flushPromises();

        expect(catalogApi.getAllCatalogProducts).toHaveBeenCalledTimes(1);
    });

    it('shows the error state when loading the full menu fails', async () => {
        catalogApi.getAllCatalogProducts.mockRejectedValue(new Error('Network error'));

        wrapper = mountWithPinia(FullMenu);

        const store = useCatalogStore();

        await store.initialize();

        const details = wrapper.get('details');

        details.element.open = true;

        await details.trigger('toggle');
        await flushPromises();

        expect(store.fullMenuError).toBe('Не удалось загрузить полное меню');

        expect(wrapper.text()).toContain('Не удалось загрузить полное меню');

        const retryButton = wrapper
            .findAll('button')
            .find((button) => button.text() === 'Повторить запрос');

        expect(retryButton).toBeDefined();

        catalogApi.getAllCatalogProducts.mockResolvedValue(catalogProducts);

        await retryButton.trigger('click');
        await flushPromises();

        expect(store.fullMenuError).toBeNull();

        expect(store.isFullMenuInitialized).toBe(true);

        expect(wrapper.findAll('dt')).toHaveLength(catalogProducts.length);

        expect(wrapper.findAll('dd')).toHaveLength(catalogProducts.length);
    });

    it('keeps the final state correct after rapid toggles', async () => {
        wrapper = mountWithPinia(FullMenu);

        const store = useCatalogStore();

        await store.initialize();

        const details = wrapper.get('details');

        for (const open of [true, false, true, false]) {
            details.element.open = open;

            await details.trigger('toggle');
        }

        await flushPromises();

        expect(details.element.open).toBe(false);

        expect(wrapper.get('summary').attributes('aria-expanded')).toBe('false');
    });
});
