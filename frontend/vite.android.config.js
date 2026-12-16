import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import web from './vite.config.js';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), 'VITE_');
    const site = env.VITE_ANDROID_SITE_URL?.trim();
    if (site) {
        const url = new URL(site);
        if (url.protocol !== 'https:' || url.origin !== site.replace(/\/$/, '')) {
            throw new Error('VITE_ANDROID_SITE_URL must be an HTTPS origin without a path');
        }
    }

    return {
        root: 'mobile',
        envDir: process.cwd(),
        publicDir: resolve('public'),
        resolve: web.resolve,
        plugins: [vue(), tailwindcss()],
        define: {
            'import.meta.env.ANDROID_PUSH_CONFIGURED': JSON.stringify(
                existsSync('android/app/google-services.json'),
            ),
        },
        build: { outDir: resolve('dist-android'), emptyOutDir: true },
    };
});
