import assert from 'node:assert/strict';
import test from 'node:test';
import {
    productImageParamsSchema,
    productImagesParamsSchema,
    reorderProductImagesSchema,
    updateProductImageSchema,
} from '../src/validators/productImageValidator.js';

test('image params retain both nested identifiers as numbers', () => {
    assert.deepEqual(productImageParamsSchema.parse({ productId: '4', id: '8' }), {
        productId: 4,
        id: 8,
    });
    assert.deepEqual(productImagesParamsSchema.parse({ productId: '4' }), { productId: 4 });
    assert.equal(productImageParamsSchema.safeParse({ productId: '0', id: '1' }).success, false);
});

test('image patch supports selecting main and sort without resetting omitted values', () => {
    assert.deepEqual(updateProductImageSchema.parse({ isMain: true }), { isMain: true });
    assert.deepEqual(updateProductImageSchema.parse({ sort: 1 }), { sort: 1 });
    for (const body of [{}, { isMain: false }, { sort: 0 }, { sort: -1 }, { path: '/any.webp' }]) {
        assert.equal(updateProductImageSchema.safeParse(body).success, false);
    }
});

test('image reorder accepts a bounded list of unique numeric IDs', () => {
    assert.deepEqual(reorderProductImagesSchema.parse({ imageIds: [3, 1, 2] }), {
        imageIds: [3, 1, 2],
    });
    for (const body of [
        {},
        { imageIds: [] },
        { imageIds: [1, 1] },
        { imageIds: ['1'] },
        { imageIds: [0] },
        { imageIds: Array.from({ length: 11 }, (_, i) => i + 1) },
        { imageIds: [1], isMain: true },
    ]) {
        assert.equal(reorderProductImagesSchema.safeParse(body).success, false);
    }
});
