import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import sharp from 'sharp';
import { uploadProductImages } from '../src/middlewares/uploadMiddleware.js';
import { IMAGE_LIMITS } from '../src/utils/imageStorage.js';

test('multipart image upload enforces field, file count, MIME and size limits', async (t) => {
    const app = express();
    app.post('/images', uploadProductImages, (req, res) => {
        res.status(201).json({ count: req.files.length });
    });
    app.use((error, req, res, next) => {
        res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : (error.status ?? 400)).json({
            code: error.code ?? null,
        });
    });

    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const url = `http://127.0.0.1:${server.address().port}/images`;
    const buffer = await sharp({
        create: { width: 4, height: 4, channels: 3, background: '#ff83bb' },
    })
        .png()
        .toBuffer();

    await t.test('accepts standard images field', async () => {
        const body = new FormData();
        body.append('images', new Blob([buffer], { type: 'image/png' }), 'photo.png');
        const response = await fetch(url, { method: 'POST', body });
        assert.equal(response.status, 201);
        assert.deepEqual(await response.json(), { count: 1 });
    });

    await t.test('rejects too many images', async () => {
        const body = new FormData();
        for (let index = 0; index < 6; index += 1) {
            body.append('images', new Blob([buffer], { type: 'image/png' }), `photo-${index}.png`);
        }
        assert.equal((await fetch(url, { method: 'POST', body })).status, 400);
    });

    await t.test('rejects unrelated fields', async () => {
        const body = new FormData();
        body.append('path', '/custom.webp');
        assert.equal((await fetch(url, { method: 'POST', body })).status, 400);
    });

    await t.test('rejects unsupported MIME type', async () => {
        const body = new FormData();
        body.append('images', new Blob(['plain text'], { type: 'text/plain' }), 'note.txt');
        assert.equal((await fetch(url, { method: 'POST', body })).status, 400);
    });

    await t.test('rejects images exceeding 5 MiB', async () => {
        const body = new FormData();
        body.append(
            'images',
            new Blob([Buffer.alloc(IMAGE_LIMITS.fileBytes + 1)], {
                type: 'image/png',
            }),
            'large.png',
        );
        assert.equal((await fetch(url, { method: 'POST', body })).status, 413);
    });
});
