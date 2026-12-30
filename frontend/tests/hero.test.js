import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createPinia } from 'pinia';
import { useCatalogStore } from '@/stores/catalog.js';
import { catalogCategories, catalogProducts } from './helpers/mockCatalog.js';
import Hero from '@/components/hero/Hero.vue';
import { setReducedMotion } from './setup';

function mountHero(options = {}) {
    const pinia = createPinia();
    const store = useCatalogStore(pinia);
    store.$patch({ categories: catalogCategories, heroProducts: catalogProducts.slice(0, 4) });
    return mount(Hero, { ...options, global: { plugins: [pinia] } });
}

const activeTab = (wrapper) => wrapper.get('[role="tab"][aria-selected="true"]');
describe('Hero drink selection', () => {
    it('updates the visible name and accessible selection, showing the current price', async () => {
        const wrapper = mountHero();
        await wrapper.findAll('[role="tab"]')[1].trigger('click');
        expect(activeTab(wrapper).text()).toContain('Мохито');
        expect(wrapper.get('#drink-panel a[href="#menu"]').text()).toContain('250');
        expect(wrapper.get('#drink-panel').text()).toContain('Освежающий лимонад');
        expect(wrapper.get('#drink-panel').attributes('aria-labelledby')).toBe('drink-tab-1');
        expect(wrapper.findAll('[role="tab"][tabindex="0"]')).toHaveLength(1);
    });
    it('supports arrow keys, Home and End with roving focus', async () => {
        const wrapper = mountHero({ attachTo: document.body });
        await activeTab(wrapper).trigger('keydown', { key: 'ArrowLeft' });
        expect(activeTab(wrapper).text()).toContain('латте');
        expect(document.activeElement).toBe(activeTab(wrapper).element);
        await activeTab(wrapper).trigger('keydown', { key: 'Home' });
        expect(activeTab(wrapper).text()).toContain('Бабл ти');
        await activeTab(wrapper).trigger('keydown', { key: 'End' });
        expect(activeTab(wrapper).text()).toContain('латте');
    });
    it('swipes horizontally and ignores vertical scrolls and cancelled gestures', async () => {
        const wrapper = mountHero();
        const stage = wrapper.get('.hero-stage');
        const start = { pointerId: 1, clientX: 250, clientY: 100, isPrimary: true };
        await stage.trigger('pointerdown', start);
        await stage.trigger('pointerup', { pointerId: 1, clientX: 100, clientY: 110 });
        expect(activeTab(wrapper).text()).toContain('Мохито');
        await stage.trigger('pointerdown', start);
        await stage.trigger('pointerup', { pointerId: 1, clientX: 200, clientY: 300 });
        expect(activeTab(wrapper).text()).toContain('Мохито');
        await stage.trigger('pointerdown', start);
        await stage.trigger('pointercancel');
        await stage.trigger('pointerup', { pointerId: 1, clientX: 100, clientY: 110 });
        expect(activeTab(wrapper).text()).toContain('Мохито');
    });
    it('only autoplays when enabled and cleans up its interval', async () => {
        vi.useFakeTimers();
        const wrapper = mountHero();
        await vi.advanceTimersByTimeAsync(6000);
        expect(activeTab(wrapper).text()).toContain('Бабл ти');
        await wrapper.get('button[aria-label="Включить автопоказ"]').trigger('click');
        await vi.advanceTimersByTimeAsync(5500);
        expect(activeTab(wrapper).text()).toContain('Мохито');
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        await nextTick();
        await vi.advanceTimersByTimeAsync(11000);
        expect(activeTab(wrapper).text()).toContain('Мохито');
        wrapper.unmount();
        expect(vi.getTimerCount()).toBe(0);
    });
    it('stops autoplay when the system requests reduced motion', async () => {
        vi.useFakeTimers();
        const wrapper = mountHero();
        await wrapper.get('button[aria-label="Включить автопоказ"]').trigger('click');
        setReducedMotion(true);
        await nextTick();
        expect(
            wrapper.get('button[aria-label="Включить автопоказ"]').attributes('disabled'),
        ).toBeDefined();
        await vi.advanceTimersByTimeAsync(11000);
        expect(activeTab(wrapper).text()).toContain('Бабл ти');
    });
    it('starts autoplay even while its button keeps focus after a click', async () => {
        vi.useFakeTimers();
        const wrapper = mountHero({ attachTo: document.body });
        const button = wrapper.get('button[aria-label="Включить автопоказ"]');
        button.element.focus();
        await button.trigger('mouseenter');
        await button.trigger('click');
        await vi.advanceTimersByTimeAsync(5500);
        expect(activeTab(wrapper).text()).toContain('Мохито');
        expect(button.attributes('aria-pressed')).toBe('true');
        await activeTab(wrapper).trigger('click');
        expect(button.attributes('aria-pressed')).toBe('false');
    });
    it('updates from published catalog, excludes hidden items and handles empty results', async () => {
        const wrapper = mountHero();
        const store = useCatalogStore();
        store.heroProducts = [{ ...catalogProducts[0], isActive: false }, catalogProducts[4]];
        await nextTick();
        expect(wrapper.findAll('[role="tab"]')).toHaveLength(1);
        expect(activeTab(wrapper).text()).toContain('Чизкейк');
        expect(
            wrapper.get('button[aria-label="Включить автопоказ"]').attributes('disabled'),
        ).toBeDefined();
        store.heroProducts = [];
        await nextTick();
        expect(wrapper.findAll('[role="tab"]')).toHaveLength(0);
        expect(wrapper.text()).toContain('Скоро здесь появятся');
    });
    it('renders the main product image and uses a placeholder on error', async () => {
        const wrapper = mountHero();
        expect(wrapper.findAll('.hero-drink')).toHaveLength(1);
        expect(wrapper.find('[role="tab"] .hero-drink').exists()).toBe(false);
        const photo = wrapper.get('.hero-stage .hero-drink img');
        expect(photo.attributes('src')).toBe('/uploads/products/pickme.webp');
        await photo.trigger('error');
        expect(wrapper.find('.hero-drink').exists()).toBe(false);
        expect(wrapper.find('.hero-stage img').exists()).toBe(false);
        expect(wrapper.get('.hero-stage').text()).toContain('Фотография пока отсутствует');
    });
});
