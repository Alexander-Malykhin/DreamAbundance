import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import Header from '@/components/header/Header.vue';

describe('Header', () => {
    it('orders via the dessert section, with a working mobile disclosure', async () => {
        const wrapper = mount(Header);
        const orders = wrapper.findAll('a').filter((link) => link.text() === 'Заказать десерт');
        expect(orders).toHaveLength(2);
        expect(orders.every((link) => link.attributes('href') === '#custom')).toBe(true);
        const burger = wrapper.get('.burger');
        expect(burger.attributes('aria-expanded')).toBe('false');
        expect(wrapper.get('.mobile-panel').attributes('inert')).toBeDefined();
        await burger.trigger('click');
        expect(burger.attributes('aria-expanded')).toBe('true');
        expect(wrapper.get('.mobile-panel').attributes('inert')).toBeUndefined();
        expect(wrapper.get('#mobile-menu').attributes('hidden')).toBeUndefined();
        await wrapper.get('#mobile-menu a[href="#menu"]').trigger('click');
        expect(burger.attributes('aria-expanded')).toBe('false');
    });
    it('closes with Escape and returns keyboard focus', async () => {
        const wrapper = mount(Header, { attachTo: document.body });
        await wrapper.get('.burger').trigger('click');
        await wrapper.get('#mobile-menu a').trigger('keydown', { key: 'Escape' });
        expect(wrapper.get('.burger').attributes('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(wrapper.get('.burger').element);
    });
    it('marks the active section in navigation', () => {
        const wrapper = mount(Header, { props: { active: 'about' } });
        expect(wrapper.get('nav a[href="#about"]').attributes('aria-current')).toBe('location');
        expect(wrapper.get('nav a[href="#menu"]').attributes('aria-current')).toBeUndefined();
    });
});
