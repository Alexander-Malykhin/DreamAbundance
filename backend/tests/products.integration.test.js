import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { access, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

test(
    'MySQL: categories, products, public catalog and product images',
    {
        skip: process.env.RUN_DB_TESTS !== 'true',
        timeout: 120_000,
    },
    async (t) => {
        assert.equal(process.env.NODE_ENV, 'test', 'Integration tests require NODE_ENV=test');
        assert.match(
            process.env.DB_NAME ?? '',
            /_test$/,
            'Use a separate database ending in _test',
        );

        const uploadDir = await mkdtemp(path.join(os.tmpdir(), 'dream-products-integration-'));
        process.env.UPLOAD_DIR = uploadDir;
        const imageDir = path.join(uploadDir, 'products');
        await mkdir(imageDir, { recursive: true });

        const { default: request } = await import('supertest');
        const { default: sharp } = await import('sharp');
        const { sequelize } = await import('../src/config/database.js');
        const { Category, Product, ProductImage, User } = await import('../src/models/index.js');
        const { signAccessToken } = await import('../src/services/authService.js');
        const { productImageService } = await import('../src/services/productImageService.js');
        const { hashPassword } = await import('../src/utils/password.js');
        const { default: app } = await import('../src/app.js');

        const prefix = `it-${randomUUID().slice(0, 12)}`;
        const categoryIds = new Set();
        const productIds = new Set();
        let userId;

        t.after(async () => {
            try {
                for (const id of productIds) {
                    try {
                        await productImageService.deleteProduct(id);
                    } catch (error) {
                        if (error.status !== 404) throw error;
                    }
                }
                for (const id of categoryIds) await Category.destroy({ where: { id } });
                if (userId) await User.unscoped().destroy({ where: { id: userId } });
            } finally {
                await sequelize.close();
                await rm(uploadDir, { recursive: true, force: true });
            }
        });

        await sequelize.authenticate();
        const admin = await User.create({
            name: 'Integration administrator',
            email: `${prefix}@example.test`,
            passwordHash: await hashPassword(`Integration-${randomUUID()}`),
            isActive: true,
            tokenVersion: 0,
        });
        userId = admin.id;
        const authorization = `Bearer ${signAccessToken(admin)}`;

        const newCategory = async (suffix) => {
            const category = await Category.create({ name: `${prefix} ${suffix}` });
            categoryIds.add(category.id);
            return category;
        };
        const primaryCategory = await newCategory('main');

        const newProduct = async (suffix, values = {}) => {
            const product = await Product.create({
                categoryId: primaryCategory.id,
                name: `${prefix} ${suffix}`,
                price: '10.00',
                ingredients: ['Молоко'],
                isActive: true,
                ...values,
            });
            productIds.add(product.id);
            return product;
        };
        const adminRequest = (method, url) =>
            request(app)[method](url).set('Authorization', authorization);
        const uploadPath = (publicPath) =>
            path.join(uploadDir, publicPath.replace(/^\/uploads\//, ''));
        const imageBuffer = await sharp({
            create: { width: 20, height: 20, channels: 3, background: '#ff83bb' },
        })
            .png()
            .toBuffer();

        await t.test('admin endpoints require a token and reject invalid IDs', async () => {
            await request(app).get('/api/products').expect(401);
            await request(app).get('/api/categories').expect(401);
            await request(app).post('/api/products').send({ name: 'Without token' }).expect(401);
            for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
                await adminRequest('get', `/api/products/${id}`).expect(400);
            }
        });

        await t.test(
            'category create, duplicate and unknown fields have stable statuses',
            async () => {
                const name = `${prefix} created category`;
                const response = await adminRequest('post', '/api/categories')
                    .send({ name })
                    .expect(201);
                categoryIds.add(response.body.id);
                assert.equal(response.body.name, name);
                await adminRequest('post', '/api/categories')
                    .send({ name: ` ${name} ` })
                    .expect(409);
                await adminRequest('post', '/api/categories')
                    .send({ name, legacy: true })
                    .expect(400);
            },
        );

        await t.test(
            'product creation saves an exact 0.29 price and normalized composition',
            async () => {
                const response = await adminRequest('post', '/api/products')
                    .send({
                        categoryId: primaryCategory.id,
                        name: `  ${prefix} latte  `,
                        ingredients: [' Эспрессо ', 'Молоко'],
                        price: 0.29,
                    })
                    .expect(201);
                productIds.add(response.body.id);
                assert.equal(response.body.price, '0.29');
                assert.equal(response.body.name, `${prefix} latte`);
                assert.deepEqual(response.body.ingredients, ['Эспрессо', 'Молоко']);
                assert.equal(response.body.isActive, true);
                assert.equal(response.body.category.id, primaryCategory.id);
                assert.deepEqual(response.body.images, []);
            },
        );

        await t.test(
            'DECIMAL upper bound is exact and invalid amount/ingredient/name inputs fail',
            async () => {
                const body = {
                    categoryId: primaryCategory.id,
                    name: `${prefix} maximum`,
                    price: '99999999.99',
                };
                const response = await adminRequest('post', '/api/products').send(body).expect(201);
                productIds.add(response.body.id);
                assert.equal(response.body.price, '99999999.99');
                for (const changes of [
                    { price: '100000000.00' },
                    { price: '1.001' },
                    { price: -1 },
                    { ingredients: 'Молоко' },
                    { ingredients: [' '] },
                    { name: ' ' },
                    { categoryId: String(primaryCategory.id) },
                    { extra: 'unsupported' },
                ]) {
                    await adminRequest('post', '/api/products')
                        .send({ ...body, ...changes })
                        .expect(400);
                }
            },
        );

        await t.test(
            'PATCH of only price preserves visibility, composition and other columns',
            async () => {
                const product = await newProduct('partial', {
                    isActive: false,
                    description: 'Сохранить описание',
                });
                const response = await adminRequest('patch', `/api/products/${product.id}`)
                    .send({ price: 12.3 })
                    .expect(200);
                assert.equal(response.body.price, '12.30');
                assert.equal(response.body.isActive, false);
                assert.deepEqual(response.body.ingredients, ['Молоко']);
                assert.equal(response.body.categoryId, primaryCategory.id);
                assert.equal(response.body.description, 'Сохранить описание');

                await adminRequest('patch', `/api/products/${product.id}`).send({}).expect(400);
                await adminRequest('patch', `/api/products/${product.id}`)
                    .send({ id: 5 })
                    .expect(400);
                const cleared = await adminRequest('patch', `/api/products/${product.id}`)
                    .send({ description: null, ingredients: [] })
                    .expect(200);
                assert.equal(cleared.body.description, null);
                assert.deepEqual(cleared.body.ingredients, []);
            },
        );

        await t.test(
            'category references are checked and categories containing products cannot be deleted',
            async () => {
                const removedCategory = await newCategory('removed');
                await Category.destroy({ where: { id: removedCategory.id } });
                categoryIds.delete(removedCategory.id);
                await adminRequest('post', '/api/products')
                    .send({
                        categoryId: removedCategory.id,
                        name: `${prefix} no category`,
                        price: 10,
                    })
                    .expect(404);

                const product = await newProduct('foreign key');
                await adminRequest('patch', `/api/products/${product.id}`)
                    .send({ categoryId: removedCategory.id })
                    .expect(404);
                await adminRequest('delete', `/api/categories/${primaryCategory.id}`).expect(409);
                assert.notEqual(await Category.findByPk(primaryCategory.id), null);
            },
        );

        await t.test(
            'pagination, searching, sorting and public visibility work with real SQL',
            async () => {
                const category = await newCategory('filters');
                const first = await newProduct('filter A', {
                    categoryId: category.id,
                    price: '30.00',
                });
                const second = await newProduct('filter B', {
                    categoryId: category.id,
                    price: '10.00',
                });
                const hidden = await newProduct('filter C', {
                    categoryId: category.id,
                    price: '20.00',
                    isActive: false,
                });
                const filters = {
                    categoryId: category.id,
                    search: `${prefix} filter`,
                    sortBy: 'price',
                    sortOrder: 'asc',
                    page: 1,
                    limit: 2,
                };

                const pageOne = await adminRequest('get', '/api/products')
                    .query(filters)
                    .expect(200);
                assert.deepEqual(
                    pageOne.body.items.map((item) => item.id),
                    [second.id, hidden.id],
                );
                assert.deepEqual(pageOne.body.pagination, {
                    page: 1,
                    limit: 2,
                    total: 3,
                    totalPages: 2,
                });
                const pageTwo = await adminRequest('get', '/api/products')
                    .query({ ...filters, page: 2 })
                    .expect(200);
                assert.deepEqual(
                    pageTwo.body.items.map((item) => item.id),
                    [first.id],
                );
                const inactive = await adminRequest('get', '/api/products')
                    .query({ categoryId: category.id, isActive: false })
                    .expect(200);
                assert.deepEqual(
                    inactive.body.items.map((item) => item.id),
                    [hidden.id],
                );
                await adminRequest('get', `/api/products/${hidden.id}`).expect(200);

                const visible = await request(app)
                    .get('/api/catalog/products')
                    .query(filters)
                    .expect(200);
                assert.deepEqual(
                    visible.body.items.map((item) => item.id),
                    [second.id, first.id],
                );
                assert.equal(visible.body.pagination.total, 2);
                await request(app).get(`/api/catalog/products/${hidden.id}`).expect(404);
                await request(app).get(`/api/catalog/products/${first.id}`).expect(200);
                await request(app)
                    .get('/api/catalog/products')
                    .query({ isActive: false })
                    .expect(400);
                const categories = await request(app).get('/api/catalog/categories').expect(200);
                assert.ok(categories.body.some((item) => item.id === category.id));
            },
        );

        await t.test(
            'real uploads, main image changes, ownership and deletion keep DB/files consistent',
            async () => {
                const category = await newCategory('images');
                const product = await newProduct('images', { categoryId: category.id });
                const other = await newProduct('other image owner');
                const baseUrl = `/api/products/${product.id}/images`;

                const upload = await adminRequest('post', baseUrl)
                    .attach('images', imageBuffer, {
                        filename: 'one.png',
                        contentType: 'image/png',
                    })
                    .attach('images', imageBuffer, {
                        filename: 'two.png',
                        contentType: 'image/png',
                    })
                    .expect(201);
                assert.equal(upload.body.length, 2);
                assert.deepEqual(
                    upload.body.map((image) => image.sort),
                    [1, 2],
                );
                assert.equal(upload.body.filter((image) => image.isMain).length, 1);
                for (const image of upload.body) {
                    assert.match(image.path, /^\/uploads\/products\/[\da-f-]+\.webp$/);
                    await access(uploadPath(image.path));
                    const metadata = await sharp(uploadPath(image.path)).metadata();
                    assert.equal(metadata.format, 'webp');
                }
                const [first, second] = upload.body;
                const foreignUpload = await adminRequest('post', `/api/products/${other.id}/images`)
                    .attach('images', imageBuffer, {
                        filename: 'other.png',
                        contentType: 'image/png',
                    })
                    .expect(201);

                const productList = await adminRequest('get', '/api/products')
                    .query({ categoryId: category.id })
                    .expect(200);
                assert.equal(productList.body.pagination.total, 1);
                assert.equal(productList.body.items[0].images.length, 2);
                const list = await adminRequest('get', baseUrl).expect(200);
                assert.equal(list.body.length, 2);

                const changed = await adminRequest('patch', `${baseUrl}/${second.id}`)
                    .send({ isMain: true, sort: 7 })
                    .expect(200);
                assert.equal(changed.body.isMain, true);
                assert.equal(changed.body.sort, 7);
                const withMain = await adminRequest('get', baseUrl).expect(200);
                assert.deepEqual(
                    withMain.body.filter((image) => image.isMain).map((image) => image.id),
                    [second.id],
                );

                await adminRequest('patch', `/api/products/${other.id}/images/${first.id}`)
                    .send({ isMain: true })
                    .expect(404);
                await adminRequest('delete', `/api/products/${other.id}/images/${first.id}`).expect(
                    404,
                );

                const reordered = await adminRequest('patch', `${baseUrl}/order`)
                    .send({ imageIds: [first.id, second.id] })
                    .expect(200);
                assert.deepEqual(
                    reordered.body.map((image) => image.id),
                    [first.id, second.id],
                );
                assert.deepEqual(
                    reordered.body.map((image) => image.sort),
                    [1, 2],
                );
                assert.deepEqual(
                    reordered.body.map((image) => image.isMain),
                    [true, false],
                );

                await adminRequest('patch', `${baseUrl}/order`)
                    .send({ imageIds: [first.id, first.id] })
                    .expect(400);
                await adminRequest('patch', `${baseUrl}/order`)
                    .send({ imageIds: [first.id] })
                    .expect(409);
                await adminRequest('patch', `${baseUrl}/order`)
                    .send({ imageIds: [first.id, foreignUpload.body[0].id] })
                    .expect(409);
                const unchanged = await adminRequest('get', baseUrl).expect(200);
                assert.deepEqual(
                    unchanged.body.map((image) => image.id),
                    [first.id, second.id],
                );
                assert.deepEqual(
                    unchanged.body.map((image) => image.sort),
                    [1, 2],
                );

                // A failed second update must roll back the already updated first image.
                ProductImage.addHook('beforeUpdate', 'integration-reorder-failure', (image) => {
                    if (image.id === first.id) throw new Error('Simulated storage failure');
                });
                try {
                    await assert.rejects(
                        () => productImageService.reorder(product.id, [second.id, first.id]),
                        /Simulated storage failure/,
                    );
                } finally {
                    ProductImage.removeHook('beforeUpdate', 'integration-reorder-failure');
                }
                const rolledBack = await adminRequest('get', baseUrl).expect(200);
                assert.deepEqual(
                    rolledBack.body.map((image) => image.sort),
                    [1, 2],
                );
                assert.deepEqual(
                    rolledBack.body.map((image) => image.isMain),
                    [true, false],
                );

                await adminRequest('delete', `${baseUrl}/${second.id}`).expect(204);
                await assert.rejects(() => access(uploadPath(second.path)), { code: 'ENOENT' });
                const promoted = await adminRequest('get', baseUrl).expect(200);
                assert.equal(promoted.body.length, 1);
                assert.equal(promoted.body[0].id, first.id);
                assert.equal(promoted.body[0].isMain, true);

                const another = await adminRequest('post', baseUrl)
                    .attach('images', imageBuffer, {
                        filename: 'three.png',
                        contentType: 'image/png',
                    })
                    .expect(201);
                const finalPaths = [first.path, another.body[0].path];
                await adminRequest('delete', `/api/products/${product.id}`).expect(204);
                productIds.delete(product.id);
                assert.equal(await ProductImage.count({ where: { productId: product.id } }), 0);
                assert.equal(await Product.findByPk(product.id), null);
                for (const imagePath of finalPaths) {
                    await assert.rejects(() => access(uploadPath(imagePath)), { code: 'ENOENT' });
                }
                await adminRequest('delete', `/api/products/${product.id}`).expect(404);
            },
        );

        await t.test('failed uploads do not leave image files or rows behind', async () => {
            const product = await newProduct('bad upload');
            const before = (await readdir(imageDir)).sort();
            await adminRequest('post', `/api/products/${product.id}/images`)
                .attach('images', Buffer.from('not an image'), {
                    filename: 'invalid.png',
                    contentType: 'image/png',
                })
                .expect(400);
            assert.equal(await ProductImage.count({ where: { productId: product.id } }), 0);
            assert.deepEqual((await readdir(imageDir)).sort(), before);

            await productImageService.deleteProduct(product.id);
            productIds.delete(product.id);
            await adminRequest('post', `/api/products/${product.id}/images`)
                .attach('images', imageBuffer, {
                    filename: 'missing.png',
                    contentType: 'image/png',
                })
                .expect(404);
            assert.deepEqual((await readdir(imageDir)).sort(), before);
        });

        await t.test('product statistics return global counts with no-store caching', async () => {
            const response = await adminRequest('get', '/api/products/stats')
                .expect('Cache-Control', 'no-store')
                .expect(200);
            const all = await Product.count();
            const active = await Product.count({ where: { isActive: true } });
            assert.deepEqual(response.body, { all, active, hidden: all - active });
        });

        await t.test(
            'legacy image migration preserves visual order and starts positions at one',
            async () => {
                const product = await newProduct('legacy image order');
                const entries = [];
                for (const [sort, isMain] of [
                    [0, false],
                    [7, true],
                    [0, false],
                ]) {
                    entries.push(
                        await ProductImage.create(
                            {
                                productId: product.id,
                                path: `/uploads/products/${randomUUID()}.webp`,
                                sort,
                                isMain,
                            },
                            { validate: false },
                        ),
                    );
                }
                const { up } = await import('../migrations/002-image-order-and-catalog-index.js');
                await up({ queryInterface: sequelize.getQueryInterface() });
                const after = await productImageService.getAll(product.id);
                assert.deepEqual(
                    after.map((image) => image.id),
                    [entries[1].id, entries[0].id, entries[2].id],
                );
                assert.deepEqual(
                    after.map((image) => image.sort),
                    [1, 2, 3],
                );
                assert.deepEqual(
                    after.map((image) => image.isMain),
                    [true, false, false],
                );
            },
        );
    },
);
