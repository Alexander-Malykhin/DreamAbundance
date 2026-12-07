// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCatalogSnapshot, serializePublicState } from '../src/utils/catalogSnapshot.js';
import { fetchCatalogSnapshot } from '../scripts/catalog-snapshot.mjs';

const input = () => ({
    categories: [{ id: 1, name: 'Чай' }],
    products: [
        {
            id: 1,
            categoryId: 1,
            name: 'Чай',
            price: '249.00',
            isActive: true,
            images: [],
            ingredients: [],
        },
    ],
});
afterEach(() => vi.unstubAllGlobals());

describe('Public build snapshot', () => {
    it('whitelists public fields and removes hidden products', () => {
        const data = input();
        data.accessToken = 'not-public';
        data.products[0].passwordHash = 'not-public';
        data.categories[0].privateNote = 'not-public';
        data.products.push({ ...data.products[0], id: 2, isActive: false });
        const snapshot = createCatalogSnapshot(data);
        expect(snapshot.products).toHaveLength(1);
        expect(JSON.stringify(snapshot)).not.toContain('not-public');
    });

    it('escapes embedded JSON without altering product text', () => {
        const state = { name: '</script><img src=x>', note: '&\u2028\u2029' };
        const serialized = serializePublicState(state);
        expect(serialized).not.toContain('<');
        expect(serialized).not.toContain('&');
        expect(JSON.parse(serialized)).toEqual(state);
    });

    it('rejects duplicate IDs, missing categories and invalid image paths', () => {
        const duplicate = input();
        duplicate.products.push(duplicate.products[0]);
        expect(() => createCatalogSnapshot(duplicate)).toThrow('duplicate');
        const missing = input();
        missing.categories = [];
        expect(() => createCatalogSnapshot(missing)).toThrow('Unknown category');
        const invalid = input();
        invalid.products[0].images = [{ path: '/unexpected/file.html' }];
        expect(() => createCatalogSnapshot(invalid)).toThrow('Invalid image');
    });

    it('loads one full catalog page and categories, without a redundant first-card request', async () => {
        const data = input();
        const request = vi.fn(async (url) =>
            Response.json(
                url.pathname.endsWith('/categories')
                    ? data.categories
                    : { items: data.products, pagination: { totalPages: 1 } },
            ),
        );
        vi.stubGlobal('fetch', request);
        const snapshot = await fetchCatalogSnapshot('https://api.example/api');
        expect(snapshot.products).toHaveLength(1);
        expect(request).toHaveBeenCalledTimes(2);
        expect(request.mock.calls.some(([url]) => url.search.includes('limit=12'))).toBe(false);
    });

    it('fails the build on API errors instead of publishing an empty catalog', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => Response.json({ message: 'unavailable' }, { status: 503 })),
        );
        await expect(fetchCatalogSnapshot('https://api.example/api')).rejects.toThrow('HTTP 503');
    });
});
