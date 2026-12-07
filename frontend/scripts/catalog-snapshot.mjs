import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { createCatalogSnapshot } from '../src/utils/catalogSnapshot.js';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function fetchCatalogSnapshot(baseURL) {
    const base = new URL(`${baseURL.replace(/\/+$/, '')}/`);
    if (
        !['http:', 'https:'].includes(base.protocol) ||
        base.username ||
        base.password ||
        base.search ||
        base.hash
    ) {
        throw new Error('CATALOG_BUILD_API_URL must be an HTTP(S) API URL without credentials');
    }
    async function get(path) {
        const response = await fetch(new URL(path, base), {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) throw new Error(`Public catalog returned HTTP ${response.status}`);
        return response.json();
    }

    const [categories, first] = await Promise.all([
        get('catalog/categories'),
        get('catalog/products?page=1&limit=100'),
    ]);
    if (
        !Array.isArray(first.items) ||
        !Number.isInteger(first.pagination?.totalPages) ||
        first.pagination.totalPages < 0 ||
        first.pagination.totalPages > 10_000
    ) {
        throw new Error('Invalid public catalog pagination');
    }
    const products = [...first.items];
    for (let page = 2; page <= first.pagination.totalPages; page += 1) {
        const response = await get(`catalog/products?page=${page}&limit=100`);
        if (!Array.isArray(response.items)) throw new Error('Invalid public catalog page');
        products.push(...response.items);
    }
    return createCatalogSnapshot({ categories, products });
}

export async function loadBuildCatalog(config) {
    const env = { ...loadEnv(config.mode, config.envDir, ''), ...process.env };
    const snapshotFile = env.CATALOG_SNAPSHOT_FILE;
    if (snapshotFile) {
        return createCatalogSnapshot(
            JSON.parse(await readFile(resolve(config.root, snapshotFile), 'utf8')),
        );
    }
    return fetchCatalogSnapshot(env.CATALOG_BUILD_API_URL || 'http://127.0.0.1:3000/api');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const env = { ...loadEnv('production', root, ''), ...process.env };
    const snapshot = await fetchCatalogSnapshot(
        env.CATALOG_BUILD_API_URL || 'http://127.0.0.1:3000/api',
    );
    const destination = resolve(root, process.argv[2] || 'deploy/catalog.snapshot.json');
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, `${JSON.stringify(snapshot, null, 4)}\n`);
    console.log(
        `Saved public catalog: ${snapshot.categories.length} categories, ${snapshot.products.length} products.`,
    );
}
