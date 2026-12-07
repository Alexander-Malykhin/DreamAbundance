import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import BaseButton from '@/ui/BaseButton.vue';
import BaseHeading from '@/ui/BaseHeading.vue';

describe('UI semantics', () => {
    it('uses a native button for actions and an anchor for navigation', () => {
        const button = mount(BaseButton, { slots: { default: 'Открыть' } });
        expect(button.element.tagName).toBe('BUTTON');
        expect(button.attributes('type')).toBe('button');
        const link = mount(BaseButton, {
            props: { href: '#custom' },
            slots: { default: 'Заказать' },
        });
        expect(link.element.tagName).toBe('A');
        expect(link.attributes('href')).toBe('#custom');
        expect(link.attributes('type')).toBeUndefined();
    });
    it('does not execute disabled actions', async () => {
        const onClick = vi.fn();
        const button = mount(BaseButton, { props: { disabled: true, onClick } });
        await button.trigger('click');
        expect(onClick).not.toHaveBeenCalled();
        const link = mount(BaseButton, { props: { disabled: true, href: '#menu' } });
        expect(link.attributes('href')).toBeUndefined();
        expect(link.attributes('tabindex')).toBe('-1');
    });
    it('allows heading level independent of visual size', () => {
        const heading = mount(BaseHeading, {
            props: { as: 'h3', size: 'card' },
            slots: { default: 'Мохито' },
        });
        expect(heading.element.tagName).toBe('H3');
        expect(heading.text()).toBe('Мохито');
    });
});
