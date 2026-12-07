import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import CustomDesserts from '@/components/custom/CustomDesserts.vue';

describe('Dessert enquiries', () => {
    it('offers a focusable native link to the contact section', () => {
        const wrapper = mount(CustomDesserts, { attachTo: document.body });
        const link = wrapper.get('#dessert-order-link');

        expect(link.element.tagName).toBe('A');
        expect(link.attributes('href')).toBe('#contacts');
        expect(link.attributes('target')).toBeUndefined();
        expect(link.text()).toBe('Хочу свой десерт');

        link.element.focus();
        expect(document.activeElement).toBe(link.element);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true });
        link.element.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it('explains the three enquiry steps without pretending to send an order', () => {
        const wrapper = mount(CustomDesserts);
        const steps = wrapper.get('ol[aria-label="Как заказать десерт"]');

        expect(steps.findAll('li')).toHaveLength(3);
        expect(steps.findAll('h3').map((heading) => heading.text())).toEqual([
            'Поделитесь идеей',
            'Выберем детали',
            'Создадим ваш десерт',
        ]);
        expect(wrapper.find('form').exists()).toBe(false);
        expect(wrapper.attributes('aria-labelledby')).toBe('custom-title');
        expect(wrapper.get('#custom-title').text()).toContain('сложности.');
    });
});
