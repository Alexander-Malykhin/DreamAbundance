import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';

import Menu from '@/components/menu/Menu.vue';
import * as catalogApi from '@/api/catalog.js';

import { mountWithPinia } from './helpers/mountWithPinia.js';

import { configureCatalogMocks, catalogProducts } from './helpers/mockCatalog.js';

vi.mock('@/api/catalog.js', () => ({
    getCatalogCategories: vi.fn(),
    getCatalogProducts: vi.fn(),
    getCatalogProductById: vi.fn(),
    getAllCatalogProducts: vi.fn(),
}));

describe('Menu', () => {
    let wrapper;

    beforeEach(() => {
        configureCatalogMocks(catalogApi);
    });

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;

        vi.restoreAllMocks();
    });

    it('loads categories and products from the public API', async () => {
        wrapper = mountWithPinia(Menu);

        await flushPromises();

        expect(catalogApi.getCatalogCategories).toHaveBeenCalled();

        expect(catalogApi.getCatalogProducts).toHaveBeenCalledWith({
            page: 1,
            limit: 12,
        });

        const cards = wrapper.findAll('#menu-track > li');

        expect(cards).toHaveLength(catalogProducts.length);

        expect(wrapper.text()).toContain('Бабл ти «Пикми»');
        expect(wrapper.text()).toContain('Мохито');
        expect(wrapper.text()).toContain('Чизкейк');
    });

    it('filters products by category and announces the result count', async () => {
        wrapper = mountWithPinia(Menu);

        await flushPromises();

        const categoryButton = wrapper
            .findAll('button')
            .find((button) => button.text() === 'Лимонады');

        expect(categoryButton).toBeDefined();

        await categoryButton.trigger('click');

        await flushPromises();

        expect(catalogApi.getCatalogProducts).toHaveBeenLastCalledWith({
            page: 1,
            limit: 12,
            categoryId: 2,
        });

        const cards = wrapper.findAll('#menu-track > li');

        expect(cards).toHaveLength(2);

        expect(wrapper.text()).toContain('Мохито');
        expect(wrapper.text()).toContain('Манго маракуйя');

        expect(wrapper.text()).toContain('Показано позиций: 2');

        expect(categoryButton.attributes('aria-pressed')).toBe('true');
    });

    it('emits the selected catalog product', async () => {
        wrapper = mountWithPinia(Menu);

        await flushPromises();

        const button = wrapper.get('button[aria-label="Посмотреть Бабл ти «Пикми»"]');

        await button.trigger('click');

        const events = wrapper.emitted('select');

        expect(events).toHaveLength(1);

        expect(events[0][0]).toMatchObject({
            id: 1,
            name: 'Бабл ти «Пикми»',
            isCatalogProduct: true,
        });
    });

    it('shows an error when the catalog cannot be loaded', async () => {
        catalogApi.getCatalogProducts.mockRejectedValueOnce(new Error('Network error'));

        wrapper = mountWithPinia(Menu);

        await flushPromises();

        expect(wrapper.text()).toContain('Не удалось обновить меню');

        const retryButton = wrapper
            .findAll('button')
            .find((button) => button.text() === 'Повторить запрос');

        expect(retryButton).toBeDefined();

        await retryButton.trigger('click');

        await flushPromises();

        expect(wrapper.findAll('#menu-track > li')).toHaveLength(catalogProducts.length);
    });

    it('supports keyboard scrolling', async () => {
        wrapper = mountWithPinia(Menu);

        await flushPromises();

        const track = wrapper.get('#menu-track');

        const scrollBy = vi.fn();

        Object.defineProperty(track.element, 'scrollBy', {
            configurable: true,
            value: scrollBy,
        });

        await track.trigger('keydown', {
            key: 'ArrowRight',
        });

        expect(scrollBy).toHaveBeenCalled();

        await track.trigger('keydown', {
            key: 'ArrowLeft',
        });

        expect(scrollBy).toHaveBeenCalledTimes(2);
    });

    it('shows a message when the selected category is empty', async () => {
        wrapper = mountWithPinia(Menu);

        await flushPromises();

        catalogApi.getCatalogProducts.mockResolvedValueOnce({
            items: [],

            pagination: {
                page: 1,
                limit: 12,
                total: 0,
                totalPages: 0,
            },
        });

        const categoryButton = wrapper
            .findAll('button')
            .find((button) => button.text() === 'Десерты');

        await categoryButton.trigger('click');

        await flushPromises();

        expect(wrapper.findAll('#menu-track > li')).toHaveLength(0);

        expect(wrapper.text()).toContain('В этой категории пока нет товаров');
    });
});
