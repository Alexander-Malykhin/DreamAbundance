import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

import { fileURLToPath, URL } from 'node:url';

import { prerenderPage } from './scripts/prerender.mjs';

export default defineConfig({
    plugins: [vue(), tailwindcss(), prerenderPage()],

    build: {
        rolldownOptions: {
            input: {
                home: fileURLToPath(new URL('./index.html', import.meta.url)),
                admin: fileURLToPath(new URL('./admin.html', import.meta.url)),
            },
        },
    },

    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),

            '@assets': fileURLToPath(new URL('./src/assets', import.meta.url)),

            '@components': fileURLToPath(new URL('./src/components', import.meta.url)),

            '@pages': fileURLToPath(new URL('./src/pages', import.meta.url)),

            '@ui': fileURLToPath(new URL('./src/ui', import.meta.url)),

            '@router': fileURLToPath(new URL('./src/router', import.meta.url)),

            '@store': fileURLToPath(new URL('./src/stores', import.meta.url)),
        },
    },

    server: {
        host: process.env.DEV_HOST || '127.0.0.1',
        port: 5173,
        watch: { usePolling: process.env.DEV_POLL === 'true' },
        strictPort: true,

        proxy: {
            '/api': {
                target: process.env.DEV_API_TARGET || 'http://127.0.0.1:3000',
                changeOrigin: true,
            },

            '/uploads': {
                target: process.env.DEV_API_TARGET || 'http://127.0.0.1:3000',
                changeOrigin: true,
            },
        },
    },

    preview: {
        host: '127.0.0.1',
        port: 4173,
        strictPort: true,

        proxy: {
            '/api': {
                target: process.env.DEV_API_TARGET || 'http://127.0.0.1:3000',
                changeOrigin: true,
            },

            '/uploads': {
                target: process.env.DEV_API_TARGET || 'http://127.0.0.1:3000',
                changeOrigin: true,
            },
        },
    },
});
