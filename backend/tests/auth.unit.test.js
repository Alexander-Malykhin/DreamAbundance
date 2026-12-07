import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test, afterEach, mock } from 'node:test';
import jwt from 'jsonwebtoken';
import {
    loginSchema,
    passwordSchema,
    changePasswordSchema,
} from '../src/validators/authValidator.js';
import { hashPassword, comparePassword } from '../src/utils/password.js';

process.env.JWT_SECRET ??= randomBytes(48).toString('hex');
process.env.JWT_EXPIRES_IN ??= '8h';

const { env } = await import('../src/config/env.js');
const { signAccessToken, verifyAccessToken, TOKEN_ISSUER, TOKEN_AUDIENCE, authService } =
    await import('../src/services/authService.js');
const { User, serializeUser } = await import('../src/models/User.js');
const { authMiddleware } = await import('../src/middlewares/authMiddleware.js');

afterEach(() => mock.restoreAll());

const user = {
    id: 7,
    name: 'Администратор',
    email: 'admin@example.test',
    isActive: true,
    tokenVersion: 3,
};

const requestWith = (token) => ({ get: () => (token ? `Bearer ${token}` : undefined) });

const is401 = (error) => error.status === 401;

test('login schema normalizes email but preserves password spaces', () => {
    const result = loginSchema.parse({ email: '  ADMIN@Example.test ', password: ' passphrase  ' });
    assert.equal(result.email, 'admin@example.test');
    assert.equal(result.password, ' passphrase  ');
    assert.equal(
        loginSchema.safeParse({ email: user.email, password: '', admin: true }).success,
        false,
    );
});

test('new passwords enforce minimum length and bcrypt UTF-8 byte limit', () => {
    assert.equal(passwordSchema.safeParse('too-short').success, false);
    assert.equal(passwordSchema.safeParse(' '.repeat(12)).success, false);
    assert.equal(passwordSchema.safeParse('д'.repeat(36)).success, true);
    assert.equal(passwordSchema.safeParse('д'.repeat(37)).success, false);
    assert.equal(passwordSchema.safeParse('a'.repeat(72)).success, true);
    assert.equal(passwordSchema.safeParse('a'.repeat(73)).success, false);
    assert.equal(
        changePasswordSchema.safeParse({
            currentPassword: 'a'.repeat(12),
            newPassword: 'a'.repeat(12),
        }).success,
        false,
    );
});

test('password is hashed with a unique salt and verifies only the original', async () => {
    const password = 'Test-only passphrase 123';
    const hash = await hashPassword(password);
    const otherHash = await hashPassword(password);
    assert.notEqual(hash, password);
    assert.notEqual(hash, otherHash);
    assert.equal(await comparePassword(password, hash), true);
    assert.equal(await comparePassword('wrong passphrase', hash), false);
});

test('access token contains expiry and token version and round-trips correctly', () => {
    const token = signAccessToken(user);
    assert.deepEqual(verifyAccessToken(token), { id: 7, version: 3 });
    const payload = jwt.decode(token);
    assert.equal(payload.iss, TOKEN_ISSUER);
    assert.equal(payload.aud, TOKEN_AUDIENCE);
    assert.ok(payload.exp > payload.iat);
    assert.equal(payload.passwordHash, undefined);
    assert.equal(payload.email, undefined);
});

test('invalid, expired, wrong-audience and wrong-algorithm tokens are rejected', () => {
    assert.throws(() => verifyAccessToken('not-a-token'), is401);
    for (const options of [
        { expiresIn: -1 },
        { audience: 'another-app' },
        { algorithm: 'HS384' },
    ]) {
        const token = jwt.sign({ version: 3 }, env.jwtSecret, {
            algorithm: 'HS256',
            subject: '7',
            issuer: TOKEN_ISSUER,
            audience: TOKEN_AUDIENCE,
            expiresIn: '1h',
            ...options,
        });
        assert.throws(() => verifyAccessToken(token), is401);
    }
});

test('middleware rejects missing token without querying the database', async () => {
    const query = mock.method(User, 'unscoped', () => {
        throw new Error('must not query');
    });
    await assert.rejects(
        authMiddleware(requestWith(), {}, () => {}),
        is401,
    );
    assert.equal(query.mock.callCount(), 0);
});

test('middleware rejects revoked or inactive user and exposes only public fields', async () => {
    const token = signAccessToken(user);
    let savedUser = { ...user, passwordHash: 'secret-hash' };
    mock.method(User, 'unscoped', () => ({ findByPk: async () => savedUser }));
    const req = requestWith(token);
    let nextCalled = false;
    await authMiddleware(req, {}, () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(req.user.id, 7);
    assert.equal(req.user.passwordHash, undefined);
    assert.equal(req.user.tokenVersion, undefined);
    savedUser = { ...savedUser, tokenVersion: 4 };
    await assert.rejects(
        authMiddleware(requestWith(token), {}, () => {}),
        is401,
    );
    savedUser = { ...savedUser, tokenVersion: 3, isActive: false };
    await assert.rejects(
        authMiddleware(requestWith(token), {}, () => {}),
        is401,
    );
    savedUser = null;
    await assert.rejects(
        authMiddleware(requestWith(token), {}, () => {}),
        is401,
    );
});

test('database failure in authentication remains a server error, not invalid credentials', async () => {
    mock.method(User, 'unscoped', () => ({
        findByPk: async () => {
            throw new Error('database unavailable');
        },
    }));
    await assert.rejects(
        authMiddleware(requestWith(signAccessToken(user)), {}, () => {}),
        /database unavailable/,
    );
});

test('wrong password and disabled user return the same login error', async () => {
    const passwordHash = await hashPassword('Test-only passphrase 123');
    let savedUser = { ...user, passwordHash, isActive: false };
    mock.method(User, 'scope', () => ({ findOne: async () => savedUser }));
    await assert.rejects(
        authService.login({ email: user.email, password: 'Test-only passphrase 123' }),
        (error) => is401(error) && error.message === 'Неверный email или пароль',
    );
    savedUser = { ...savedUser, isActive: true };
    await assert.rejects(
        authService.login({ email: user.email, password: 'another password' }),
        (error) => is401(error) && error.message === 'Неверный email или пароль',
    );
});

test('model JSON and user serializer never expose credentials', () => {
    const instance = User.build({ ...user, passwordHash: 'secret-hash' });
    assert.equal(instance.toJSON().passwordHash, undefined);
    assert.equal(instance.toJSON().tokenVersion, undefined);
    assert.equal(serializeUser({ ...user, passwordHash: 'secret-hash' }).passwordHash, undefined);
});
