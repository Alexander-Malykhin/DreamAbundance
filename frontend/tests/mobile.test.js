import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { fetchMenu, menuItems } from '../mobile/catalog.js';
import MobileApp from '../mobile/MobileApp.vue';

const phone = vi.hoisted(() => {
    const events = new Map();
    const remove = vi.fn();
    const addListener = async (name, callback) => {
        events.set(name, callback);
        return { remove };
    };
    return {
        events,
        addListener,
        remove,
        minimizeApp: vi.fn(async () => {}),
        open: vi.fn(async () => {}),
        set: vi.fn(async () => {}),
        impact: vi.fn(async () => {}),
        get: vi.fn(async () => ({ value: '[]' })),
        http: vi.fn(),
        register: vi.fn(),
    };
});
vi.mock('@capacitor/core', () => ({
    Capacitor: { isNativePlatform: () => true },
    CapacitorHttp: { get: phone.http },
}));
vi.mock('@capacitor/app', () => ({ App: phone }));
vi.mock('@capacitor/browser', () => ({ Browser: phone }));
vi.mock('@capacitor/keyboard', () => ({ Keyboard: phone }));
vi.mock('@capacitor/preferences', () => ({ Preferences: phone }));
vi.mock('@capacitor/network', () => ({
    Network: { ...phone, getStatus: async () => ({ connected: true }) },
}));
vi.mock('@capacitor/haptics', () => ({ Haptics: phone, ImpactStyle: { Light: 'LIGHT' } }));
vi.mock('@capacitor/status-bar', () => ({
    StatusBar: { setStyle: async () => {} },
    Style: { Dark: 'DARK' },
}));
vi.mock('@capacitor/splash-screen', () => ({ SplashScreen: { hide: async () => {} } }));
vi.mock('@capacitor/push-notifications', () => ({ PushNotifications: phone }));

const sample = vi.hoisted(() => ({
    categories: [{ id: 2, name: 'Кофе' }],
    products: [
        {
            id: 7,
            name: 'Латте',
            categoryId: 2,
            price: '120',
            ingredients: ['молоко'],
            images: [{ id: 1, path: '/uploads/products/photo.webp', isMain: true }],
        },
    ],
}));
vi.mock('../deploy/catalog.snapshot.json', () => ({ default: sample }));

describe('Android catalog', () => {
    it('uses the bundled data without requesting local upload URLs', () => {
        const [item] = menuItems(sample);
        expect(item.name).toBe('Латте');
        expect(item.image).toBeNull();
        expect(item.images).toEqual([]);
    });

    it('resolves validated photo paths against the public site', () => {
        expect(menuItems(sample, 'https://cafe.example')[0].image).toBe(
            'https://cafe.example/uploads/products/photo.webp',
        );
        const product = { ...sample.products[0], images: [{ path: '//other.example/file.png' }] };
        expect(() =>
            menuItems({ ...sample, products: [product] }, 'https://cafe.example'),
        ).toThrow();
    });

    it('collects every page before replacing the menu', async () => {
        const request = vi
            .fn()
            .mockResolvedValueOnce(sample.categories)
            .mockResolvedValueOnce({ items: sample.products, pagination: { totalPages: 2 } })
            .mockResolvedValueOnce({ items: [{ ...sample.products[0], id: 8 }] });
        const data = await fetchMenu(request);
        expect(data.products.map((item) => item.id)).toEqual([7, 8]);
        expect(request).toHaveBeenLastCalledWith('products?page=2&limit=100');
    });
});

describe('Android controls', () => {
    beforeEach(() => {
        phone.events.clear();
        vi.stubGlobal('scrollTo', vi.fn());
    });

    it('keeps the user in the app until search and the secondary tab have closed', async () => {
        const app = mount(MobileApp);
        await flushPromises();
        await app.findAll('nav button')[1].trigger('click');
        await app.get('[aria-label="Поиск по меню"]').trigger('click');
        await app.get('input').setValue('молоко');
        phone.events.get('keyboardWillShow')();
        await nextTick();
        expect(app.find('nav').exists()).toBe(false);
        phone.events.get('keyboardWillHide')();
        const back = phone.events.get('backButton');
        back();
        await nextTick();
        expect(app.find('input').exists()).toBe(false);
        expect(app.get('[aria-current="page"]').text()).toBe('Избранное');
        back();
        await nextTick();
        expect(app.get('[aria-current="page"]').text()).toBe('Меню');
        expect(phone.minimizeApp).not.toHaveBeenCalled();
        back();
        expect(phone.minimizeApp).toHaveBeenCalledOnce();
        expect(phone.register).not.toHaveBeenCalled();
        app.unmount();
        expect(phone.remove).toHaveBeenCalledTimes(phone.events.size);
    });

    it('saves favorites, handles network changes and opens only external links in Browser', async () => {
        const app = mount(MobileApp);
        await flushPromises();
        await app.get('[aria-label="Избранное — Латте"]').trigger('click');
        expect(phone.set).toHaveBeenCalledWith({ key: 'cafe.favorites.v1', value: '[7]' });
        expect(phone.impact).toHaveBeenCalledOnce();
        await app.get('.dessert').trigger('click');
        await app.get('#dessert-order-link').trigger('click');
        expect(phone.open).not.toHaveBeenCalled();
        phone.events.get('networkStatusChange')({ connected: false });
        const map = app.get('a[href^="https://yandex.ru/maps/"]');
        await map.trigger('click');
        expect(phone.open).not.toHaveBeenCalled();
        phone.events.get('networkStatusChange')({ connected: true });
        await map.trigger('click');
        expect(phone.open).toHaveBeenCalledWith(
            expect.objectContaining({ url: map.attributes('href') }),
        );
    });
});
