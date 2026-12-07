import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';

import HomePage from '@/pages/HomePage.vue';
import * as catalogApi from '@/api/catalog.js';

import { mountWithPinia } from './helpers/mountWithPinia.js';

import { configureCatalogMocks } from './helpers/mockCatalog.js';

vi.mock('@/api/catalog.js', () => ({
    getCatalogCategories: vi.fn(),
    getCatalogProducts: vi.fn(),
    getCatalogProductById: vi.fn(),
    getAllCatalogProducts: vi.fn(),
}));

describe('Home page integration', () => {
    let wrapper;

    beforeEach(() => {
        configureCatalogMocks(catalogApi);

        if (!HTMLDialogElement.prototype.showModal) {
            Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
                configurable: true,

                value() {
                    this.setAttribute('open', '');
                },
            });
        }

        if (!HTMLDialogElement.prototype.close) {
            Object.defineProperty(HTMLDialogElement.prototype, 'close', {
                configurable: true,

                value() {
                    this.removeAttribute('open');
                },
            });
        }
    });

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;

        vi.restoreAllMocks();
    });

    it('has a single main heading and working section targets', async () => {
        wrapper = mountWithPinia(HomePage);

        await flushPromises();

        expect(wrapper.findAll('h1')).toHaveLength(1);
        expect(wrapper.findAll('main')).toHaveLength(1);

        const sections = ['home', 'menu', 'about', 'custom', 'contacts'];

        for (const id of sections) {
            expect(wrapper.find(`#${id}`).exists()).toBe(true);
        }

        expect(wrapper.find('a[href="#main"]').exists()).toBe(true);
    });

    it('loads the public catalog on the home page', async () => {
        wrapper = mountWithPinia(HomePage);

        await flushPromises();

        expect(catalogApi.getCatalogCategories).toHaveBeenCalled();
        expect(catalogApi.getCatalogProducts).toHaveBeenCalled();

        expect(wrapper.text()).toContain('Бабл ти «Пикми»');
        expect(wrapper.text()).toContain('Мохито');
    });

    it('opens a product modal with details from the public API', async () => {
        wrapper = mountWithPinia(HomePage, {
            attachTo: document.body,
        });

        await flushPromises();

        const button = wrapper.get('button[aria-label="Посмотреть Бабл ти «Пикми»"]');

        await button.trigger('click');

        await flushPromises();

        expect(catalogApi.getCatalogProductById).toHaveBeenCalledWith(1);

        const dialog = document.body.querySelector('dialog[aria-labelledby="menu-product-title"]');

        expect(dialog).not.toBeNull();

        expect(dialog.textContent).toContain('Бабл ти «Пикми»');
        expect(dialog.textContent).toContain('Ягодный бабл ти');
        expect(dialog.textContent).toContain('Молоко');
        expect(dialog.textContent).toContain('Клубника');
        expect(dialog.textContent).toContain('Тапиока');
    });

    it('closes the product modal and restores page scrolling', async () => {
        const originalOverflow = document.body.style.overflow;

        wrapper = mountWithPinia(HomePage, {
            attachTo: document.body,
        });

        await flushPromises();

        await wrapper.get('button[aria-label="Посмотреть Бабл ти «Пикми»"]').trigger('click');

        await flushPromises();

        expect(document.body.style.overflow).toBe('hidden');

        const closeButton = document.body.querySelector(
            'button[aria-label="Закрыть карточку товара"]',
        );

        expect(closeButton).not.toBeNull();

        closeButton.click();

        await flushPromises();

        expect(
            document.body.querySelector('dialog[aria-labelledby="menu-product-title"]'),
        ).toBeNull();

        expect(document.body.style.overflow).toBe(originalOverflow);
    });
});
