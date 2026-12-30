import { createServer } from 'vite';
import vue from '@vitejs/plugin-vue';

import { createSeoHead, normalizeSiteUrl } from './seo.mjs';
import { loadBuildCatalog } from './catalog-snapshot.mjs';

// Match the production nginx fallback for direct admin navigations.
function serveAdminRoutes(server) {
    server.middlewares.use((request, _response, next) => {
        if (
            /^\/admin(?:[/?]|$)/.test(request.url) &&
            request.headers.accept?.includes('text/html')
        ) {
            request.url = '/admin.html';
        }
        next();
    });
}

export function prerenderPage() {
    let config;
    let siteUrl;

    return {
        name: 'cafe-static-page',
        configureServer: serveAdminRoutes,
        configurePreviewServer: serveAdminRoutes,

        configResolved(resolvedConfig) {
            config = resolvedConfig;
            siteUrl = normalizeSiteUrl(config.env.VITE_SITE_URL);
        },

        transformIndexHtml: {
            order: 'pre',

            async handler(template, context) {
                if (context.path === '/admin.html') return template;

                if (!template.includes('<!--seo-head-->')) {
                    throw new Error('SEO placeholder missing from index.html');
                }

                const html = template.replace('<!--seo-head-->', () => createSeoHead(siteUrl));

                if (config.command !== 'build') {
                    return html;
                }

                if (!html.includes('<!--app-html-->')) {
                    throw new Error('Prerender placeholder missing from index.html');
                }

                const startedAt = performance.now();

                config.logger.info('[prerender] Loading public catalog...');

                const server = await createServer({
                    configFile: false,

                    root: config.root,
                    mode: config.mode,
                    base: config.base,
                    envDir: config.envDir,

                    plugins: [vue()],

                    resolve: {
                        alias: config.resolve.alias,
                    },

                    appType: 'custom',

                    server: {
                        middlewareMode: true,
                        hmr: false,
                        watch: null,
                    },

                    optimizeDeps: {
                        noDiscovery: true,
                        include: [],
                    },

                    logLevel: 'error',
                });

                try {
                    const { render } = await server.ssrLoadModule('/src/entry-server.js');

                    if (typeof render !== 'function') {
                        throw new Error('Server entry must export render()');
                    }

                    const snapshot = await loadBuildCatalog(config);
                    const content = await render('/', snapshot);

                    if (typeof content !== 'string' || !content.trim()) {
                        throw new Error('Prerender returned an empty page');
                    }

                    if (!/<h1\b/.test(content)) {
                        throw new Error('Prerendered page is missing the main heading');
                    }

                    if (!content.includes('id="catalog-initial-state"')) {
                        throw new Error('Prerendered catalog state is missing');
                    }

                    const duration = Math.round(performance.now() - startedAt);

                    config.logger.info(`[prerender] Page generated successfully in ${duration}ms`);

                    return html.replace('<!--app-html-->', () => content);
                } catch (error) {
                    throw new Error(`[prerender] Failed to generate home page: ${error.message}`, {
                        cause: error,
                    });
                } finally {
                    await server.close();
                }
            },
        },

        generateBundle() {
            const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/'];

            if (siteUrl) {
                robots.push('');
                robots.push(`Sitemap: ${siteUrl}sitemap.xml`);
            }

            this.emitFile({
                type: 'asset',
                fileName: 'robots.txt',
                source: `${robots.join('\n')}\n`,
            });

            if (!siteUrl) return;

            const escapedUrl = siteUrl
                .replaceAll('&', '&amp;')
                .replaceAll('<', '&lt;')
                .replaceAll('>', '&gt;');

            this.emitFile({
                type: 'asset',
                fileName: 'sitemap.xml',
                source: [
                    '<?xml version="1.0" encoding="UTF-8"?>',
                    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
                    '    <url>',
                    `        <loc>${escapedUrl}</loc>`,
                    '    </url>',
                    '</urlset>',
                    '',
                ].join('\n'),
            });
        },
    };
}
