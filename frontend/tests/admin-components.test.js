import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ProductsPagination from '@/components/admin/products/ProductsPagination.vue';
import ProductImageCard from '@/components/admin/products/ProductImageCard.vue';
import ProductImages from '@/components/admin/products/ProductImages.vue';
import CategoryForm from '@/components/admin/categories/CategoryForm.vue';
import BaseModal from '@/ui/BaseModal.vue';
import { useToastStore } from '@/stores/toast.js';
import * as categoriesApi from '@/api/categories.js';
import * as imageApi from '@/api/productImages.js';
import { apiError, deferred } from './helpers/deferred.js';
import { installDialogMethods } from './helpers/dialog.js';

vi.mock('@/api/categories.js', () => ({
    getCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
}));
vi.mock('@/api/productImages.js', () => ({
    getProductImages: vi.fn(),
    uploadProductImages: vi.fn(),
    updateProductImage: vi.fn(),
    deleteProductImage: vi.fn(),
    reorderProductImages: vi.fn(),
}));

let pinia;
beforeEach(() => {
    vi.resetAllMocks();
    pinia = createPinia();
    setActivePinia(pinia);
    installDialogMethods();
});

const pagination = { page: 1, limit: 6, total: 6, totalPages: 1 };
const image = { id: 1, path: '/uploads/example.webp', sort: 1, isMain: true };

describe('Admin controls', () => {
    it('shows product pagination only after the page capacity is exceeded', async () => {
        const wrapper = mount(ProductsPagination, { props: { pagination } });
        expect(wrapper.find('nav').exists()).toBe(false);
        await wrapper.setProps({ pagination: { ...pagination, total: 7, totalPages: 2 } });
        expect(wrapper.get('nav').attributes('aria-label')).toBe('Пагинация товаров');
        expect(wrapper.text()).toContain('1–6 из 7');
        await wrapper.get('button[aria-label="Следующая страница"]').trigger('click');
        expect(wrapper.emitted('change-page')).toEqual([[2]]);
        await wrapper.setProps({ isLoading: true });
        expect(wrapper.findAll('button').every((button) => button.element.disabled)).toBe(true);
    });

    it('accepts a one-based gallery position and refuses zero or out-of-range values', async () => {
        const wrapper = mount(ProductImageCard, { props: { image, maxSort: 3 } });
        const input = wrapper.get('input');
        for (const invalid of ['0', '4', '1.5', '']) {
            await input.setValue(invalid);
            expect(wrapper.emitted('change-sort')).toBeUndefined();
        }
        await input.setValue('3');
        expect(wrapper.emitted('change-sort')).toEqual([[1, 3]]);
        await wrapper.setProps({ disabled: true });
        await input.setValue('2');
        expect(wrapper.emitted('change-sort')).toHaveLength(1);
    });

    it('keeps entered category text on conflict and clears it after a successful retry', async () => {
        categoriesApi.createCategory
            .mockRejectedValueOnce(apiError(409))
            .mockResolvedValueOnce({ id: 2, name: 'Чай' });
        const wrapper = mount(CategoryForm, { global: { plugins: [pinia] } });
        await wrapper.get('input').setValue('Чай');
        await wrapper.get('form').trigger('submit');
        await flushPromises();
        expect(wrapper.get('[role="alert"]').text()).toContain('уже существует');
        expect(wrapper.get('input').element.value).toBe('Чай');
        await wrapper.get('form').trigger('submit');
        await flushPromises();
        expect(wrapper.get('input').element.value).toBe('');
        expect(wrapper.find('[role="alert"]').exists()).toBe(false);
        expect(useToastStore().notifications.at(-1).message).toContain('успешно создана');
        useToastStore().clear();
    });

    it('blocks duplicate category creation while the first submission is pending', async () => {
        const request = deferred();
        categoriesApi.createCategory.mockReturnValue(request.promise);
        const wrapper = mount(CategoryForm, { global: { plugins: [pinia] } });
        await wrapper.get('input').setValue('Чай');
        await wrapper.get('form').trigger('submit');
        await wrapper.get('form').trigger('submit');
        expect(categoriesApi.createCategory).toHaveBeenCalledTimes(1);
        expect(wrapper.get('button[type="submit"]').element.disabled).toBe(true);
        request.resolve({ id: 1, name: 'Чай' });
        await flushPromises();
        useToastStore().clear();
    });

    it('keeps a modal open while busy and finishes closing after its animation', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const wrapper = mount(BaseModal, { props: { title: 'Проверка', disabled: true } });
        const dialog = new DOMWrapper(document.querySelector('dialog'));
        await dialog.trigger('cancel');
        expect(wrapper.emitted('close')).toBeUndefined();
        expect(dialog.element.open).toBe(true);
        await wrapper.setProps({ disabled: false });
        await dialog.trigger('cancel');
        expect(wrapper.emitted('close')).toBeUndefined();
        await vi.advanceTimersByTimeAsync(350);
        expect(wrapper.emitted('close')).toHaveLength(1);
        expect(dialog.element.open).toBe(false);
    });

    it('closes immediately for reduced-motion preference', async () => {
        const media = new EventTarget();
        Object.assign(media, { matches: true });
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => media),
        );
        const wrapper = mount(BaseModal, { props: { title: 'Проверка' } });
        await new DOMWrapper(document.querySelector('dialog')).trigger('cancel');
        expect(wrapper.emitted('close')).toHaveLength(1);
    });

    it('keeps photo deletion errors visible inside the modal and not behind it', async () => {
        imageApi.deleteProductImage.mockRejectedValue(apiError(500, 'Ошибка хранения фотографии'));
        const wrapper = mount(ProductImages, {
            props: { productId: 7, images: [image] },
            global: { plugins: [pinia] },
        });
        const deleteButton = wrapper
            .findAll('button')
            .find((button) => button.text() === 'Удалить фото');
        await deleteButton.trigger('click');
        const dialog = new DOMWrapper(document.querySelector('dialog'));
        await dialog
            .findAll('button')
            .find((button) => button.text() === 'Удалить фото')
            .trigger('click');
        await flushPromises();
        expect(dialog.get('[role="alert"]').text()).toBe('Ошибка хранения фотографии');
        expect(dialog.element.open).toBe(true);
        expect(wrapper.emitted('busy-change').at(-1)).toEqual([false]);
        expect(useToastStore().notifications).toEqual([]);
    });

    it('allows numeric ordering on touch devices without making images draggable', () => {
        const wrapper = mount(ProductImages, {
            props: { productId: 7, images: [image] },
            global: { plugins: [pinia] },
        });
        expect(wrapper.get('[draggable]').attributes('draggable')).toBe('false');
        expect(wrapper.get('input[type="number"]').element.disabled).toBe(false);
    });
});
