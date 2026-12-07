import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import MenuProductGallery from '@/components/menu/MenuProductGallery.vue';

const images = [
    { id: 1, path: '/uploads/products/one.webp' },
    { id: 2, path: '/uploads/products/two.webp' },
];
describe('Product gallery gestures', () => {
    it('keeps the image during vertical scrolling and switches on a horizontal swipe', async () => {
        const wrapper = mount(MenuProductGallery, { props: { images, name: 'Чай' } });
        const surface = wrapper.get('[tabindex="0"]');
        await surface.trigger('touchstart', { changedTouches: [{ clientX: 200, clientY: 100 }] });
        await surface.trigger('touchend', { changedTouches: [{ clientX: 140, clientY: 400 }] });
        expect(wrapper.get('[aria-label="Показать фотографию 1"]').attributes('aria-pressed')).toBe(
            'true',
        );
        await surface.trigger('touchstart', { changedTouches: [{ clientX: 200, clientY: 100 }] });
        await surface.trigger('touchend', { changedTouches: [{ clientX: 80, clientY: 110 }] });
        expect(wrapper.get('[aria-label="Показать фотографию 2"]').attributes('aria-pressed')).toBe(
            'true',
        );
        wrapper.unmount();
    });

    it('removes only the image whose request failed', async () => {
        const wrapper = mount(MenuProductGallery, { props: { images, name: 'Чай' } });
        const oldImage = wrapper.get('img[data-path]');
        await wrapper.get('[aria-label="Следующая фотография"]').trigger('click');
        await oldImage.trigger('error');
        expect(wrapper.get('img[data-path]').attributes('src')).toBe('/uploads/products/two.webp');
        expect(wrapper.text()).not.toContain('Фотография пока отсутствует');
        wrapper.unmount();
    });
});
