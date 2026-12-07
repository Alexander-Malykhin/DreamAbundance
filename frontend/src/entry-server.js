import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createPinia } from 'pinia';
import App from './App.vue';
import { createAppRouter } from '@/router/router.js';
import { useCatalogStore } from '@/stores/catalog.js';
import { createCatalogSnapshot, serializePublicState } from '@/utils/catalogSnapshot.js';

export async function render(url = '/', catalog) {
    const app = createSSRApp(App);
    const pinia = createPinia();
    const router = createAppRouter(true);
    app.use(pinia);
    app.use(router);
    await router.push(url);
    await router.isReady();

    if (router.currentRoute.value.path === '/') {
        const snapshot = createCatalogSnapshot(catalog);
        const limit = 12;
        useCatalogStore(pinia).$patch({
            categories: snapshot.categories,
            products: snapshot.products.slice(0, limit),
            heroProducts: snapshot.products.slice(0, limit),
            allProducts: snapshot.products,
            pagination: {
                page: 1,
                limit,
                total: snapshot.products.length,
                totalPages: Math.ceil(snapshot.products.length / limit),
            },
            isInitialized: true,
            isFullMenuInitialized: true,
            // A build snapshot is not a fresh browser request. Refresh on first disclosure.
            fullMenuFetchedAt: 0,
        });
    }

    const html = await renderToString(app);
    const state = serializePublicState({ catalog: pinia.state.value.catalog });
    return `${html}<script id="catalog-initial-state" type="application/json">${state}</script>`;
}
