import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';
import request from 'supertest';
import { ApiError } from '../src/errors/ApiError.js';
import { errorMiddleware } from '../src/middlewares/errorMiddleware.js';
import { validate } from '../src/middlewares/validateMiddleware.js';
import { idParamsSchema } from '../src/validators/commonValidator.js';
import { createCategorySchema } from '../src/validators/categoryValidator.js';
import app from '../src/app.js';
import { sequelize } from '../src/config/database.js';

after(() => sequelize.close());

test('health and missing routes return the documented JSON', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
    await request(app).get('/api/no-such-route').expect(404, { message: 'Маршрут не найден' });
});

test('readiness distinguishes an unavailable database without exposing connection details', async (t) => {
    t.mock.method(sequelize, 'query', async () => []);
    await request(app)
        .get('/api/ready')
        .expect('Cache-Control', 'no-store')
        .expect(200, { status: 'ok' });

    sequelize.query.mock.mockImplementation(async () => {
        throw new Error('private connection details');
    });
    const response = await request(app).get('/api/ready').expect(503);
    assert.deepEqual(response.body, { status: 'unavailable' });
});

test('new admin aggregate and reorder routes require authentication and cannot be cached', async () => {
    for (const route of ['/api/products/stats', '/api/users/stats']) {
        await request(app).get(route).expect('Cache-Control', 'no-store').expect(401);
    }
    await request(app)
        .patch('/api/products/1/images/order')
        .send({ imageIds: [1] })
        .expect('Cache-Control', 'no-store')
        .expect(401);
});

test('malformed JSON, oversized JSON and disallowed CORS have explicit statuses', async () => {
    await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{')
        .expect(400);
    await request(app)
        .post('/api/auth/login')
        .send({ value: 'x'.repeat(110000) })
        .expect(413);
    await request(app)
        .get('/api/health')
        .set('Origin', 'https://not-configured.example')
        .expect(403);
    await request(app)
        .get('/api/health')
        .set('Origin', 'http://127.0.0.1:5173')
        .expect('Access-Control-Allow-Origin', 'http://127.0.0.1:5173')
        .expect(200);
});

test('successive validation preserves transformed params and body', async () => {
    const api = express();
    api.use(express.json());
    api.post(
        '/:id',
        validate(idParamsSchema, 'params'),
        validate(createCategorySchema),
        (req, res) => {
            res.json(req.validated);
        },
    );
    api.use(errorMiddleware);
    await request(api)
        .post('/12')
        .send({ name: '  Кофе  ' })
        .expect(200, {
            params: { id: 12 },
            body: { name: 'Кофе' },
        });
    await request(api).post('/0').send({ name: 'Кофе' }).expect(400);
    await request(api).post('/1').send({ name: ' ' }).expect(400);
});

test('Express 5 forwards rejected async handlers to the error middleware', async () => {
    const api = express();
    api.get('/', async () => {
        throw ApiError.notFound('Нет записи');
    });
    api.use(errorMiddleware);
    await request(api).get('/').expect(404, { message: 'Нет записи' });
});
