import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    catalogProductQuerySchema,
    createProductSchema,
    productQuerySchema,
    updateProductSchema,
} from '../src/validators/productValidator.js';

const minimalProduct = { categoryId: 1, name: '  Латте  ', price: 350 };

test('create product normalizes values and supplies create-only defaults', () => {
    assert.deepEqual(createProductSchema.parse(minimalProduct), {
        categoryId: 1,
        name: 'Латте',
        ingredients: [],
        price: '350.00',
        isActive: true,
    });
});

test('PATCH price preserves omitted ingredients, visibility and category', () => {
    assert.deepEqual(updateProductSchema.parse({ price: '123.45' }), { price: '123.45' });
    assert.deepEqual(updateProductSchema.parse({ isActive: false }), { isActive: false });
    assert.deepEqual(updateProductSchema.parse({ ingredients: [] }), { ingredients: [] });
    assert.deepEqual(updateProductSchema.parse({ description: null }), { description: null });
});

test('PATCH rejects empty objects and unknown fields', () => {
    for (const body of [{}, { id: 7 }, { category: { id: 7 } }, { name: 'Кофе', admin: true }]) {
        assert.equal(updateProductSchema.safeParse(body).success, false);
    }
});

test('prices accept exact amounts including 0.29 and the DECIMAL(10,2) upper bound', () => {
    for (const [price, expected] of [
        [0, '0.00'],
        [0.29, '0.29'],
        [10.1, '10.10'],
        ['10.01', '10.01'],
        ['99999999.99', '99999999.99'],
    ]) {
        assert.equal(createProductSchema.parse({ ...minimalProduct, price }).price, expected);
    }
});

test('prices reject negative, nonfinite, overprecision and out-of-range values', () => {
    for (const price of [-1, 1.001, 100000000, Infinity, NaN, '1.234', 'abc', null]) {
        assert.equal(createProductSchema.safeParse({ ...minimalProduct, price }).success, false);
    }
});

test('ingredients must be a bounded array of nonempty strings', () => {
    for (const ingredients of ['Молоко', [123], [' '], null, Array(51).fill('Молоко')]) {
        assert.equal(
            createProductSchema.safeParse({ ...minimalProduct, ingredients }).success,
            false,
        );
    }
    assert.deepEqual(
        createProductSchema.parse({ ...minimalProduct, ingredients: [' Молоко '] }).ingredients,
        ['Молоко'],
    );
});

test('body IDs are numeric positive MySQL INT values', () => {
    for (const categoryId of ['1', 0, -1, 1.5, 2147483648]) {
        assert.equal(
            createProductSchema.safeParse({ ...minimalProduct, categoryId }).success,
            false,
        );
    }
});

test('admin query preserves false, transforms IDs, and bounds pagination', () => {
    const query = productQuerySchema.parse({ categoryId: '2', isActive: 'false' });
    assert.equal(query.categoryId, 2);
    assert.equal(query.isActive, false);
    assert.equal(query.page, 1);
    assert.equal(query.limit, 20);
    for (const input of [{ limit: '101' }, { sortBy: 'unknown' }, { isActive: '0' }, { x: '1' }]) {
        assert.equal(productQuerySchema.safeParse(input).success, false);
    }
});

test('public catalog cannot request hidden products and supports regular filters', () => {
    assert.equal(catalogProductQuerySchema.safeParse({ isActive: 'false' }).success, false);
    assert.equal(
        catalogProductQuerySchema.safeParse({ categoryId: '1', search: 'Латте' }).success,
        true,
    );
});
