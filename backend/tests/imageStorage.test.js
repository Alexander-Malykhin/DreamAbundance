import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import {
    IMAGE_LIMITS,
    cleanupImages,
    convertImage,
    imageFilePath,
    removeImage,
    saveImage,
} from '../src/utils/imageStorage.js';

const png = async (width = 64, height = 32) =>
    sharp({
        create: { width, height, channels: 3, background: '#83e5de' },
    })
        .png()
        .toBuffer();

test('image storage converts PNG into bounded WebP and strips metadata', async () => {
    const converted = await convertImage(await png(2400, 1200));
    const metadata = await sharp(converted).metadata();

    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.width, 2000);
    assert.equal(metadata.height, 1000);
    assert.equal(metadata.exif, undefined);
});

test('image storage does not enlarge small images', async () => {
    const metadata = await sharp(await convertImage(await png())).metadata();
    assert.equal(metadata.width, 64);
    assert.equal(metadata.height, 32);
});

test('image storage validates actual image contents', async () => {
    await assert.rejects(convertImage(Buffer.from('not an image')), { status: 400 });
    await assert.rejects(
        convertImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')),
        { status: 400 },
    );
    await assert.rejects(convertImage(Buffer.alloc(0)), { status: 400 });
    await assert.rejects(convertImage(Buffer.alloc(IMAGE_LIMITS.fileBytes + 1)), { status: 413 });
});

test('image storage saves generated paths and cleanup tolerates absent files', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'dream-images-'));

    try {
        const converted = await convertImage(await png());
        const publicPath = await saveImage(converted, directory);
        assert.match(publicPath, /^\/uploads\/products\/[\da-f-]+\.webp$/);
        assert.deepEqual(await readFile(imageFilePath(publicPath, directory)), converted);

        await removeImage(publicPath, directory);
        await removeImage(publicPath, directory);
        assert.deepEqual(await readdir(path.join(directory, 'products')), []);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test('image storage rejects non-generated paths instead of deleting arbitrary files', async () => {
    assert.throws(() => imageFilePath('/uploads/products/custom-name.webp', '/tmp'));
    assert.throws(() => imageFilePath('/other/file.webp', '/tmp'));

    const logged = [];
    await cleanupImages(['/other/file.webp'], '/tmp', { error: (...args) => logged.push(args) });
    assert.equal(logged.length, 1);
});
