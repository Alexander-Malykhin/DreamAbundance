import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    createUserSchema,
    updateUserSchema,
    userQuerySchema,
} from '../src/validators/userValidator.js';

test('creating an admin requires name, email and a strong password', () => {
    const result = createUserSchema.parse({
        name: '  Саша ',
        email: 'ADMIN@Example.test',
        password: 'Test-only passphrase 123',
    });
    assert.equal(result.name, 'Саша');
    assert.equal(result.email, 'admin@example.test');
    assert.equal(result.isActive, true);
    assert.equal(
        createUserSchema.safeParse({ name: 'Саша', email: 'not-an-email', password: 'short' })
            .success,
        false,
    );
});

test('PATCH has no create defaults and rejects empty or privileged fields', () => {
    assert.deepEqual(updateUserSchema.parse({ name: '  Новое имя ' }), { name: 'Новое имя' });
    assert.equal(updateUserSchema.safeParse({}).success, false);
    assert.equal(updateUserSchema.safeParse({ tokenVersion: 0 }).success, false);
    assert.equal(updateUserSchema.safeParse({ passwordHash: 'hash' }).success, false);
    assert.equal(updateUserSchema.safeParse({ id: 2 }).success, false);
});

test('admin search only accepts bounded pagination and explicit boolean filters', () => {
    assert.deepEqual(userQuerySchema.parse({}), { page: 1, limit: 20 });
    assert.equal(userQuerySchema.parse({ isActive: 'false' }).isActive, false);
    for (const bad of [
        { limit: '1000' },
        { page: '-1' },
        { isActive: 'yes' },
        { passwordHash: 'value' },
    ]) {
        assert.equal(userQuerySchema.safeParse(bad).success, false);
    }
});
