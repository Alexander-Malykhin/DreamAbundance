import { CapacitorHttp } from '@capacitor/core';
import { ref, shallowRef } from 'vue';
import { createCatalogSnapshot } from '@/utils/catalogSnapshot.js';
import { normalizeCatalogProduct } from '@/utils/catalog.js';
import bundled from '../deploy/catalog.snapshot.json';

const site = import.meta.env.VITE_ANDROID_SITE_URL?.trim().replace(/\/$/, '') || '';

export function menuItems(data, origin = '') {
    const { categories, products } = createCatalogSnapshot(data);
    return products.map((product, index) => {
        // /uploads is served by nginx, never by the local Capacitor WebView.
        const images = origin
            ? product.images.map((image) => ({ ...image, path: origin + image.path }))
            : [];
        return normalizeCatalogProduct({ ...product, images }, categories, index);
    });
}

async function request(path) {
    const response = await CapacitorHttp.get({
        url: site + '/api/catalog/' + path,
        headers: { Accept: 'application/json' },
        connectTimeout: 8000,
        readTimeout: 10000,
    });
    if (response.status !== 200) throw new Error('Catalog HTTP ' + response.status);
    return response.data;
}

export async function fetchMenu(get = request) {
    const [categories, first] = await Promise.all([
        get('categories'),
        get('products?page=1&limit=100'),
    ]);
    const pages = first.pagination?.totalPages;
    if (!Number.isSafeInteger(pages) || pages < 0 || pages > 10000 || !Array.isArray(first.items)) {
        throw new Error('Invalid public catalog pagination');
    }
    const products = [...first.items];
    for (let page = 2; page <= pages; page++) {
        const data = await get('products?page=' + page + '&limit=100');
        products.push(...data.items);
    }
    return { categories, products };
}

export function useMenu() {
    const items = shallowRef(menuItems(bundled));
    const saved = ref(true);
    const refreshing = ref(false);
    const failed = ref(false);

    async function refresh() {
        if (!site || refreshing.value) return;
        refreshing.value = true;
        try {
            items.value = menuItems(await fetchMenu(), site);
            saved.value = false;
            failed.value = false;
        } catch {
            failed.value = true;
        } finally {
            refreshing.value = false;
        }
    }

    return { items, saved, failed, refreshing, refresh };
}
