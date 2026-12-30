import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const stateFile = new URL('../.docker-smoke-state.json', import.meta.url);
const base = new URL(process.env.SMOKE_BASE_URL || 'http://127.0.0.1:8080');
const keepFixture = process.argv.includes('--keep-fixture');
const verifyFixture = process.argv.includes('--verify-fixture');
assert.ok(!(keepFixture && verifyFixture), 'Choose one persistence mode');

const uuidWebp = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.webp$/;
const inApi = (script, filename) => {
    assert.match(filename, uuidWebp);
    return execFileSync(
        'docker',
        ['compose', 'exec', '-T', 'api', 'node', '--input-type=module', '-e', script, filename],
        { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
};

async function request(path, status = 200) {
    const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10_000) });
    assert.equal(response.status, status, `${path}: expected HTTP ${status}`);
    return response;
}

let fixture;
let ownsFixture = false;
let leaveFixture = false;
try {
    for (const path of ['/api/health', '/api/ready']) {
        const response = await request(path);
        assert.match(response.headers.get('cache-control') || '', /no-store/);
        assert.equal((await response.json()).status, 'ok');
    }

    const catalog = await request('/api/catalog/products?page=1&limit=1');
    assert.match(catalog.headers.get('cache-control') || '', /no-store/);
    const products = await catalog.json();
    assert.ok(Array.isArray(products.items), 'Public catalog must return an items array');

    const home = await request('/');
    const html = await home.text();
    assert.match(html, /id="catalog-initial-state"/, 'SSG catalog state is missing');
    assert.match(html, /<h1\b/, 'SSG heading is missing');
    const script = html.match(/<script\b[^>]*\bsrc="(\/assets\/[^"#?]+\.js)"/);
    assert.ok(script, 'Built JavaScript entry is missing');
    const asset = await request(script[1]);
    assert.match(asset.headers.get('cache-control') || '', /immutable/);
    assert.match(asset.headers.get('content-type') || '', /javascript/);
    await asset.arrayBuffer();

    for (const path of ['/admin', '/admin/login', '/admin/dashboard', '/admin/products/1/edit']) {
        const admin = await request(path);
        assert.match(admin.headers.get('cache-control') || '', /no-store/);
        assert.match(admin.headers.get('x-robots-tag') || '', /noindex/);
        const adminHtml = await admin.text();
        assert.ok(adminHtml.includes(script[1]), 'Missing application entry on ' + path);
        assert.match(adminHtml, /name="robots" content="noindex/);
        assert.doesNotMatch(adminHtml, /catalog-initial-state|hero-title|id="menu"/);
    }

    const missing = randomUUID();
    for (const path of [
        `/api/${missing}`,
        `/${missing}.txt`,
        `/${missing}.xml`,
        `/assets/${missing}.js`,
        `/uploads/products/${missing}.webp`,
    ]) {
        const response = await request(path, 404);
        assert.match(
            response.headers.get('cache-control') || '',
            /no-store/,
            `${path}: error cache`,
        );
        assert.doesNotMatch(
            await response.text(),
            /id="app"/,
            `${path}: must not be the SPA shell`,
        );
    }

    let expectedDigest;
    if (verifyFixture) {
        const state = JSON.parse(await readFile(stateFile, 'utf8'));
        assert.match(state.filename, uuidWebp);
        assert.equal(state.origin, base.origin, 'Persistence probe origin changed');
        fixture = state.filename;
        ownsFixture = true;
        expectedDigest = state.sha256;
    } else {
        fixture = `${randomUUID()}.webp`;
        inApi(
            `import { mkdir, writeFile } from 'node:fs/promises';
             import { join } from 'node:path';
             import sharp from 'sharp';
             const directory = join(process.env.UPLOAD_DIR, 'products');
             await mkdir(directory, { recursive: true });
             const image = await sharp({ create: { width: 2, height: 2, channels: 3,
                 background: { r: 255, g: 131, b: 187 } } }).webp().toBuffer();
             await writeFile(join(directory, process.argv[1]), image, { flag: 'wx' });`,
            fixture,
        );
        ownsFixture = true;
    }

    const upload = await request(`/uploads/products/${fixture}`);
    assert.match(upload.headers.get('cache-control') || '', /max-age=31536000/);
    assert.match(upload.headers.get('cache-control') || '', /immutable/);
    assert.match(upload.headers.get('content-type') || '', /image\/webp/);
    const digest = createHash('sha256')
        .update(Buffer.from(await upload.arrayBuffer()))
        .digest('hex');
    if (expectedDigest)
        assert.equal(digest, expectedDigest, 'Upload changed after container recreation');
    if (keepFixture) {
        await writeFile(
            stateFile,
            JSON.stringify({ filename: fixture, sha256: digest, origin: base.origin }),
            {
                flag: 'wx',
            },
        );
        leaveFixture = true;
    }
    console.log(
        `Docker checks passed: API/DB readiness, catalog, SSG, admin route, static 404 and cache headers${verifyFixture ? ', upload persistence' : ''}.`,
    );
} finally {
    if (ownsFixture && !leaveFixture) {
        inApi(
            `import { unlink } from 'node:fs/promises';
             import { join } from 'node:path';
             try { await unlink(join(process.env.UPLOAD_DIR, 'products', process.argv[1])); }
             catch (error) { if (error.code !== 'ENOENT') throw error; }`,
            fixture,
        );
        if (verifyFixture) await unlink(stateFile);
    }
}
