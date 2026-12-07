import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'product-service-tests-only-secret-32-characters';

const { Op } = await import('sequelize');
const { sequelize } = await import('../src/config/database.js');
const { Category } = await import('../src/models/Category.js');
const { Product } = await import('../src/models/Product.js');
const { productImageService } = await import('../src/services/productImageService.js');
const { productService } = await import('../src/services/productService.js');

after(() => sequelize.close());

const transactionStub = { LOCK: { UPDATE: 'UPDATE', SHARE: 'SHARE' } };

test('public listing always forces active products and keeps deterministic ordering', async (t) => {
    let options;
    t.mock.method(productService, 'paginate', async (value) => {
        options = value;
        return { items: [], pagination: { total: 0 } };
    });

    await productService.getPublicAll({
        isActive: false,
        categoryId: 3,
        search: '100%_',
        sortBy: 'price',
        sortOrder: 'asc',
    });

    assert.equal(options.where.isActive, true);
    assert.equal(options.where.categoryId, 3);
    assert.equal(options.where[Op.or][0].name[Op.like], '%100\\%\\_%');
    assert.deepEqual(options.order, [
        ['price', 'ASC'],
        ['id', 'ASC'],
    ]);
    assert.equal(
        options.include.find((include) => include.association === 'images').separate,
        true,
    );
    assert.equal(options.distinct, true);
});

test('public product detail filters hidden products at the database query', async (t) => {
    let options;
    t.mock.method(Product, 'findOne', async (value) => {
        options = value;
        return null;
    });

    await assert.rejects(() => productService.getPublicById(7), { status: 404 });
    assert.deepEqual(options.where, { id: 7, isActive: true });
});

test('update returns missing product before checking a replacement category', async (t) => {
    t.mock.method(sequelize, 'transaction', async (callback) => callback(transactionStub));
    t.mock.method(Product, 'findByPk', async () => null);
    const categoryLookup = t.mock.method(Category, 'findByPk', async () => ({ id: 2 }));

    await assert.rejects(() => productService.update(999, { categoryId: 2 }), { status: 404 });
    assert.equal(categoryLookup.mock.callCount(), 0);
});

test('price-only update does not replace ingredients or revalidate omitted category', async (t) => {
    t.mock.method(sequelize, 'transaction', async (callback) => callback(transactionStub));
    let savedData;
    const product = {
        id: 2,
        async update(data) {
            savedData = data;
        },
    };
    let lookup = 0;
    const updated = { id: 2, price: '12.30', ingredients: ['Молоко'], isActive: false };
    t.mock.method(Product, 'findByPk', async () => (++lookup === 1 ? product : updated));
    const categoryLookup = t.mock.method(Category, 'findByPk', async () => ({ id: 3 }));

    assert.deepEqual(await productService.update(2, { price: '12.30' }), updated);
    assert.deepEqual(savedData, { price: '12.30' });
    assert.equal(categoryLookup.mock.callCount(), 0);
});

test('creation requires an existing category before inserting the product', async (t) => {
    t.mock.method(sequelize, 'transaction', async (callback) => callback(transactionStub));
    t.mock.method(Category, 'findByPk', async () => null);
    const create = t.mock.method(Product, 'create', async () => ({ id: 1 }));

    await assert.rejects(
        () => productService.create({ categoryId: 999, name: 'Латте', price: '1.00' }),
        { status: 404 },
    );
    assert.equal(create.mock.callCount(), 0);
});

test('product deletion delegates to the operation that also cleans uploaded images', async (t) => {
    const remove = t.mock.method(productImageService, 'deleteProduct', async () => undefined);

    await productService.delete(12);
    assert.deepEqual(remove.mock.calls[0].arguments, [12]);
});

test('product statistics normalize count values and support an empty catalog', async (t) => {
    const query = t.mock.method(sequelize, 'query', async () => [{ total: '12', active: '8' }]);
    assert.deepEqual(await productService.getStats(), { all: 12, active: 8, hidden: 4 });
    assert.equal(query.mock.callCount(), 1);
    query.mock.mockImplementation(async () => [{ total: 0, active: 0 }]);
    assert.deepEqual(await productService.getStats(), { all: 0, active: 0, hidden: 0 });
});
