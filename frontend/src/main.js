import { createApp, createSSRApp } from 'vue';
import { createPinia } from 'pinia';

import { createAppRouter } from '@/router/router.js';

import App from './App.vue';

import './style.css';

const root = document.getElementById('app');

const isHydration = root.children.length > 0 && window.location.pathname === '/';

const app = isHydration ? createSSRApp(App) : createApp(App);

const pinia = createPinia();

function restoreInitialState() {
    const stateElement = document.getElementById('catalog-initial-state');

    if (!stateElement) return;

    try {
        const initialState = JSON.parse(stateElement.textContent || '{}');

        if (initialState.catalog) {
            pinia.state.value.catalog = initialState.catalog;
        }
    } catch (error) {
        console.error('Не удалось восстановить начальное состояние каталога', error);
    } finally {
        stateElement.remove();
    }
}

restoreInitialState();

const router = createAppRouter();

app.use(pinia);
app.use(router);

router.isReady().then(() => {
    app.mount(root);
});
