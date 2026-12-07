import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const runDatabaseTests = process.env.RUN_DB_TESTS === 'true';

test(
    'authentication and administrator API with MySQL',
    { skip: !runDatabaseTests, timeout: 90000 },
    async (t) => {
        assert.match(
            process.env.DB_NAME ?? '',
            /_test$/,
            'Integration tests require a dedicated *_test database',
        );

        const [
            { default: request },
            { Op },
            { default: app },
            { sequelize },
            { User },
            { hashPassword },
        ] = await Promise.all([
            import('supertest'),
            import('sequelize'),
            import('../src/app.js'),
            import('../src/config/database.js'),
            import('../src/models/User.js'),
            import('../src/utils/password.js'),
        ]);
        assert.match(sequelize.getDatabaseName(), /_test$/);

        const prefix = `auth_it_${randomUUID().replaceAll('-', '')}`;
        const emails = new Set();
        const password = 'Test-only initial password 123';
        const hash = await hashPassword(password);

        const emailFor = (label) => {
            const email = `${prefix}_${label}@example.test`;
            emails.add(email);
            return email;
        };
        const createAdmin = async (label, isActive = true) =>
            User.create({
                name: `${prefix} ${label}`,
                email: emailFor(label),
                passwordHash: hash,
                isActive,
            });
        const login = async (user, currentPassword = password) => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({ email: user.email, password: currentPassword })
                .expect(200);
            assert.equal(response.body.tokenType, 'Bearer');
            assert.ok(response.body.expiresIn > 0);
            return response.body.accessToken;
        };
        const noCredentials = (value) => {
            if (value && typeof value === 'object') {
                for (const [key, nested] of Object.entries(value)) {
                    assert.ok(
                        ![
                            'password',
                            'passwordHash',
                            'password_hash',
                            'tokenVersion',
                            'token_version',
                        ].includes(key),
                        `Unexpected credential field in HTTP response: ${key}`,
                    );
                    noCredentials(nested);
                }
            }
        };

        try {
            await t.test('protected routes require authentication', async () => {
                await request(app).get('/api/users').expect(401);
                await request(app).get('/api/auth/me').expect(401);
            });

            await t.test('login, me and logout revoke previously issued tokens', async () => {
                const user = await createAdmin('session');
                const token = await login(user);
                const me = await request(app)
                    .get('/api/auth/me')
                    .auth(token, { type: 'bearer' })
                    .expect(200);
                assert.equal(me.body.id, user.id);
                assert.equal(me.headers['cache-control'], 'no-store');
                noCredentials(me.body);
                await request(app)
                    .post('/api/auth/logout')
                    .auth(token, { type: 'bearer' })
                    .expect(204);
                await request(app).get('/api/auth/me').auth(token, { type: 'bearer' }).expect(401);
                const replacementToken = await login(user);
                await request(app)
                    .get('/api/auth/me')
                    .auth(replacementToken, { type: 'bearer' })
                    .expect(200);
            });

            await t.test(
                'unknown email, invalid password and inactive admin have the same login response',
                async () => {
                    const active = await createAdmin('bad_password');
                    const inactive = await createAdmin('inactive', false);
                    const inputs = [
                        { email: active.email, password: 'Test-only incorrect password' },
                        { email: emailFor('missing'), password },
                        { email: inactive.email, password },
                    ];
                    for (const body of inputs) {
                        const response = await request(app)
                            .post('/api/auth/login')
                            .send(body)
                            .expect(401);
                        assert.deepEqual(response.body, { message: 'Неверный email или пароль' });
                    }
                },
            );

            await t.test(
                'password change checks current password and invalidates all old tokens',
                async () => {
                    const user = await createAdmin('password');
                    const token = await login(user);
                    const secondToken = await login(user);
                    const nextPassword = 'Test-only replacement password 456';
                    await request(app)
                        .patch('/api/auth/password')
                        .auth(token, { type: 'bearer' })
                        .send({
                            currentPassword: 'Test-only wrong password',
                            newPassword: nextPassword,
                        })
                        .expect(400);
                    await request(app)
                        .patch('/api/auth/password')
                        .auth(token, { type: 'bearer' })
                        .send({ currentPassword: password, newPassword: nextPassword })
                        .expect(204);
                    for (const oldToken of [token, secondToken]) {
                        await request(app)
                            .get('/api/auth/me')
                            .auth(oldToken, { type: 'bearer' })
                            .expect(401);
                    }
                    await request(app)
                        .post('/api/auth/login')
                        .send({ email: user.email, password })
                        .expect(401);
                    const fresh = await login(user, nextPassword);
                    await request(app)
                        .get('/api/auth/me')
                        .auth(fresh, { type: 'bearer' })
                        .expect(200);
                },
            );

            await t.test(
                'admin CRUD sanitizes output, filters users, revokes on disable/reset and deletes',
                async () => {
                    const actor = await createAdmin('manager');
                    const actorToken = await login(actor);
                    const body = { name: `${prefix} child`, email: emailFor('child'), password };
                    const created = await request(app)
                        .post('/api/users')
                        .auth(actorToken, { type: 'bearer' })
                        .send(body)
                        .expect(201);
                    noCredentials(created.body);
                    const childId = created.body.id;
                    assert.ok(Number.isInteger(childId));
                    const childToken = await login(created.body);
                    await request(app)
                        .post('/api/users')
                        .auth(actorToken, { type: 'bearer' })
                        .send(body)
                        .expect(409);
                    const one = await request(app)
                        .get(`/api/users/${childId}`)
                        .auth(actorToken, { type: 'bearer' })
                        .expect(200);
                    noCredentials(one.body);
                    const list = await request(app)
                        .get('/api/users')
                        .query({ search: `${prefix} child`, limit: 10 })
                        .auth(actorToken, { type: 'bearer' })
                        .expect(200);
                    assert.equal(list.body.pagination.total, 1);
                    assert.equal(list.body.items[0].id, childId);
                    noCredentials(list.body);

                    const statistics = await request(app)
                        .get('/api/users/stats')
                        .auth(actorToken, { type: 'bearer' })
                        .expect('Cache-Control', 'no-store')
                        .expect(200);
                    const total = await User.count();
                    const active = await User.count({ where: { isActive: true } });
                    assert.deepEqual(statistics.body, { total, active, inactive: total - active });

                    const inactive = await request(app)
                        .patch(`/api/users/${childId}`)
                        .auth(actorToken, { type: 'bearer' })
                        .send({ isActive: false })
                        .expect(200);
                    assert.equal(inactive.body.isActive, false);
                    noCredentials(inactive.body);
                    await request(app)
                        .get('/api/auth/me')
                        .auth(childToken, { type: 'bearer' })
                        .expect(401);
                    await request(app)
                        .patch(`/api/users/${childId}`)
                        .auth(actorToken, { type: 'bearer' })
                        .send({ isActive: true })
                        .expect(200);
                    const reactivatedToken = await login(created.body);
                    await request(app)
                        .get('/api/auth/me')
                        .auth(childToken, { type: 'bearer' })
                        .expect(401);

                    const resetPassword = 'Test-only reset password 789';
                    await request(app)
                        .patch(`/api/users/${childId}`)
                        .auth(actorToken, { type: 'bearer' })
                        .send({ name: 'Updated test admin', password: resetPassword })
                        .expect(200);
                    await request(app)
                        .get('/api/auth/me')
                        .auth(reactivatedToken, { type: 'bearer' })
                        .expect(401);
                    await request(app)
                        .post('/api/auth/login')
                        .send({ email: body.email, password })
                        .expect(401);
                    const afterResetToken = await login(created.body, resetPassword);
                    await request(app)
                        .delete(`/api/users/${childId}`)
                        .auth(actorToken, { type: 'bearer' })
                        .expect(204);
                    await request(app)
                        .get('/api/auth/me')
                        .auth(afterResetToken, { type: 'bearer' })
                        .expect(401);
                    await request(app)
                        .get(`/api/users/${childId}`)
                        .auth(actorToken, { type: 'bearer' })
                        .expect(404);
                },
            );

            await t.test('administrator cannot delete or disable their own account', async () => {
                const actor = await createAdmin('self_guard');
                const token = await login(actor);
                await request(app)
                    .patch(`/api/users/${actor.id}`)
                    .auth(token, { type: 'bearer' })
                    .send({ isActive: false })
                    .expect(409);
                await request(app)
                    .delete(`/api/users/${actor.id}`)
                    .auth(token, { type: 'bearer' })
                    .expect(409);
                await request(app).get('/api/auth/me').auth(token, { type: 'bearer' }).expect(200);
            });

            await t.test(
                'concurrent cross-deactivation leaves one active admin and rejects the other request',
                async () => {
                    const first = await createAdmin('race_first');
                    const second = await createAdmin('race_second');
                    const [firstToken, secondToken] = await Promise.all([
                        login(first),
                        login(second),
                    ]);
                    const responses = await Promise.all([
                        request(app)
                            .patch(`/api/users/${second.id}`)
                            .auth(firstToken, { type: 'bearer' })
                            .send({ isActive: false }),
                        request(app)
                            .patch(`/api/users/${first.id}`)
                            .auth(secondToken, { type: 'bearer' })
                            .send({ isActive: false }),
                    ]);
                    const statuses = responses
                        .map((response) => response.status)
                        .sort((a, b) => a - b);
                    assert.deepEqual(statuses, [200, 401]);
                    const remaining = await User.count({
                        where: { id: { [Op.in]: [first.id, second.id] }, isActive: true },
                    });
                    assert.equal(remaining, 1);
                },
            );
        } finally {
            try {
                await User.unscoped().destroy({ where: { email: { [Op.in]: [...emails] } } });
            } finally {
                await sequelize.close();
            }
        }
    },
);
