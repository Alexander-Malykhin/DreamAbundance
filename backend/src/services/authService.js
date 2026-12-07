import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { sequelize } from '../config/database.js';
import { env } from '../config/env.js';
import { ApiError } from '../errors/ApiError.js';
import { User, serializeUser } from '../models/User.js';
import { comparePassword, hashPassword } from '../utils/password.js';

export const TOKEN_ISSUER = 'dream-abundance-api';
export const TOKEN_AUDIENCE = 'dream-abundance-admin';

let dummyHashPromise;
const getDummyHash = () => {
    dummyHashPromise ??= hashPassword(randomBytes(32).toString('hex'));
    return dummyHashPromise;
};

export const signAccessToken = (user) =>
    jwt.sign({ version: user.tokenVersion }, env.jwtSecret, {
        algorithm: 'HS256',
        subject: String(user.id),
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
        expiresIn: env.jwtExpiresIn,
    });

export const verifyAccessToken = (token) => {
    let payload;
    try {
        payload = jwt.verify(token, env.jwtSecret, {
            algorithms: ['HS256'],
            issuer: TOKEN_ISSUER,
            audience: TOKEN_AUDIENCE,
        });
    } catch {
        throw ApiError.unauthorized('Сессия истекла или недействительна. Войдите снова');
    }

    if (!payload || typeof payload !== 'object') {
        throw ApiError.unauthorized('Недействительная сессия');
    }
    const id = Number(payload.sub);
    if (
        !/^\d+$/.test(payload.sub ?? '') ||
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > 2147483647 ||
        !Number.isInteger(payload.version) ||
        payload.version < 0 ||
        !Number.isInteger(payload.exp)
    ) {
        throw ApiError.unauthorized('Недействительная сессия');
    }

    return { id, version: payload.version };
};

class AuthService {
    async login({ email, password }) {
        const user = await User.scope('withCredentials').findOne({ where: { email } });
        const passwordMatches = await comparePassword(
            password,
            user?.passwordHash ?? (await getDummyHash()),
        );

        if (!user || !passwordMatches || !user.isActive) {
            throw ApiError.unauthorized('Неверный email или пароль');
        }

        const accessToken = signAccessToken(user);
        const payload = jwt.decode(accessToken);

        return {
            accessToken,
            tokenType: 'Bearer',
            expiresIn: payload.exp - payload.iat,
            user: serializeUser(user),
        };
    }

    async logout(userId) {
        await User.unscoped().increment('tokenVersion', { where: { id: userId } });
    }

    async changePassword(userId, { currentPassword, newPassword }) {
        const newHash = await hashPassword(newPassword);

        await sequelize.transaction(async (transaction) => {
            const user = await User.scope('withCredentials').findByPk(userId, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (!user || !user.isActive) {
                throw ApiError.unauthorized('Сессия недействительна. Войдите снова');
            }
            if (!(await comparePassword(currentPassword, user.passwordHash))) {
                throw ApiError.badRequest('Текущий пароль указан неверно');
            }

            await user.update(
                {
                    passwordHash: newHash,
                    tokenVersion: user.tokenVersion + 1,
                },
                { transaction },
            );
        });
    }
}

export const authService = new AuthService();
