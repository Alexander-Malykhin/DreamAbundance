import assert from 'node:assert/strict';

import { readFile, stat } from 'node:fs/promises';

import { createSeoHead, normalizeSiteUrl } from './seo.mjs';

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const adminHtml = await readFile(new URL('../dist/admin.html', import.meta.url), 'utf8');

assert.match(adminHtml, /id="app"/);
assert.match(adminHtml, /name="robots" content="noindex/);
assert.doesNotMatch(adminHtml, /catalog-initial-state|hero-title|id="menu"|rel="canonical"/);
const entry = (page) => page.match(/<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"/)?.[1];
assert.ok(entry(adminHtml), 'Admin HTML needs a built application entry');
assert.equal(entry(adminHtml), entry(html));

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Expected exactly one h1');

assert.equal((html.match(/<main\b/g) || []).length, 1, 'Expected one main landmark');

assert.match(html, /<html\b[^>]*\blang="ru"/);

assert.ok(!html.includes('<!--app-html-->'), 'Page must contain prerendered content');

assert.ok(!html.includes('<!--seo-head-->'), 'Document head must contain SEO metadata');

assert.ok(
    !/(?:(?:src|href)="|url\(["']?)\/src\//.test(html),
    'Prerendered asset paths must be built by Vite',
);

for (const text of ['Ни в чём', 'Колхозная ул.', 'Десерты', 'Место встречи']) {
    assert.ok(html.includes(text), `Missing static content: ${text}`);
}

const stateMatch = html.match(
    /<script\b(?=[^>]*\bid="catalog-initial-state")(?=[^>]*\btype="application\/json")[^>]*>([\s\S]*?)<\/script>/,
);

assert.ok(stateMatch, 'Initial catalog state is missing');

const initialState = JSON.parse(stateMatch[1]);

assert.ok(initialState.catalog, 'Catalog state is missing');

const catalog = initialState.catalog;

assert.equal(catalog.isInitialized, true, 'Catalog must be initialized during prerendering');

assert.equal(
    catalog.isFullMenuInitialized,
    true,
    'Full menu must be initialized during prerendering',
);

assert.ok(Array.isArray(catalog.categories), 'Catalog categories must be an array');

assert.ok(Array.isArray(catalog.products), 'Catalog products must be an array');

assert.ok(Array.isArray(catalog.allProducts), 'Full catalog must be an array');
assert.deepEqual(
    catalog.heroProducts,
    catalog.products,
    'Hero must use the first published catalog page',
);

assert.equal(initialState.auth, undefined, 'Authentication state must not be exposed');

assert.deepEqual(Object.keys(initialState), ['catalog'], 'Only public catalog state is allowed');

assert.ok(
    catalog.allProducts.every((product) => product.isActive !== false),
    'Hidden products must not be exposed in prerendered state',
);

const renderedHtml = html.replace(stateMatch[0], '');

for (const product of catalog.products) {
    assert.ok(
        renderedHtml.includes(escapeHtml(product.name)),
        `Product is missing from prerendered HTML: ${product.name}`,
    );
}

for (const product of catalog.allProducts) {
    assert.ok(
        renderedHtml.includes(escapeHtml(product.name)),
        `Product is missing from full menu: ${product.name}`,
    );
}

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);

assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML ids');

for (const match of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(match[1]), `Broken anchor: ${match[1]}`);
}

for (const match of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(match[0], /\balt="[^"]*"/, 'Image missing alternative text');

    assert.match(match[0], /\bwidth="\d+"/, 'Image missing width');

    assert.match(match[0], /\bheight="\d+"/, 'Image missing height');
}

const assetPaths = new Set([
    ...[...html.matchAll(/(?:src|href)="(\/(?:assets|fonts)\/[^"#?]+)(?:[#?][^"]*)?"/g)].map(
        (match) => match[1],
    ),

    ...[...html.matchAll(/url\(["']?(\/(?:assets|fonts)\/[^)"'\s]+)["']?\)/g)].map(
        (match) => match[1],
    ),
]);

for (const path of assetPaths) {
    assert.ok(
        (await stat(new URL(`../dist${path}`, import.meta.url))).size > 0,

        `Empty/missing asset: ${path}`,
    );
}

for (const match of html.matchAll(/<use\b[^>]*\bhref="([^"#]+)#([^"]+)"/g)) {
    const sprite = await readFile(new URL(`../dist${match[1]}`, import.meta.url), 'utf8');
    assert.ok(sprite.includes(`id="${match[2]}"`), `Missing SVG symbol: ${match[2]}`);
}

const schemaMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);

assert.ok(schemaMatch, 'Structured data is missing');

const schema = JSON.parse(schemaMatch[1]);

assert.equal(schema['@type'], 'CafeOrCoffeeShop');

assert.equal(schema.address.addressLocality, 'Изобильный');

assert.equal(schema.aggregateRating, undefined, 'Do not invent ratings');

assert.equal(schema.openingHours, undefined, 'Do not invent opening hours');

assert.equal(schema.openingHoursSpecification, undefined, 'Do not invent opening hours');

const robots = await readFile(new URL('../dist/robots.txt', import.meta.url), 'utf8');

assert.match(robots, /^Disallow: \/admin/m);
assert.match(robots, /^Disallow: \/api/m);

const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);

if (canonical) {
    const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');

    assert.ok(
        sitemap.includes(`<loc>${canonical[1]}</loc>`),
        'Sitemap must match the canonical URL',
    );

    assert.ok(robots.includes(`Sitemap: ${canonical[1]}sitemap.xml`));
} else {
    assert.ok(!robots.includes('Sitemap:'), 'No sitemap URL before the domain is configured');

    await assert.rejects(stat(new URL('../dist/sitemap.xml', import.meta.url)), {
        code: 'ENOENT',
    });
}

assert.ok(!createSeoHead('').includes('rel="canonical"'), 'No invented canonical domain');

const configured = createSeoHead('https://cafe.example/');

assert.match(configured, /rel="canonical" href="https:\/\/cafe\.example\/"/);

assert.match(configured, /og:image/);

assert.throws(() => normalizeSiteUrl('javascript:alert(1)'));

assert.throws(() => normalizeSiteUrl('https://cafe.example/path'));

console.log(
    `Static SEO checks passed:
    Categories: ${catalog.categories.length}
    Menu products: ${catalog.products.length}
    Full catalog products: ${catalog.allProducts.length}
    Local assets: ${assetPaths.size}
    Catalog hydration state: OK
    Landmarks and headings: OK
    Structured data: OK
    Domain configuration: OK`,
);
