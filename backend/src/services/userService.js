import { Op, QueryTypes, Transaction } from 'sequelize';
import { sequelize } from '../config/database.js';
import { ApiError } from '../errors/ApiError.js';
import { User, serializeUser } from '../models/User.js';
import { hashPassword } from '../utils/password.js';

// All changes to the admin list take the same row locks in the same order.
// This also prevents two admins from disabling each other concurrently.
const withLockedUsers = (actorId, callback) =>
    sequelize.transaction(
        { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED },
        async (transaction) => {
            const users = await User.unscoped().findAll({
                attributes: ['id', 'isActive'],
                order: [['id', 'ASC']],
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            const actor = users.find((user) => user.id === actorId);
            if (!actor?.isActive) {
                throw ApiError.unauthorized('Сессия недействительна. Войдите снова');
            }
            return callback(transaction, users);
        },
    );

const checkEmail = async (email, ownId, transaction) => {
    const existing = await User.findOne({ where: { email }, transaction });
    if (existing && existing.id !== ownId) {
        throw ApiError.conflict('Администратор с таким email уже существует');
    }
};

class UserService {
    async getStats() {
        const [row] = await sequelize.query(
            'SELECT COUNT(*) AS total, COALESCE(SUM(is_active = 1), 0) AS active FROM users',
            { type: QueryTypes.SELECT },
        );
        const total = Number(row.total);
        const active = Number(row.active);
        return { total, active, inactive: total - active };
    }

    async getAll({ page = 1, limit = 20, search, isActive } = {}) {
        const where = {};
        if (isActive !== undefined) where.isActive = isActive;
        if (search) {
            where[Op.or] = [
                { name: { [Op.like]: `%${search.replace(/[\\%_]/g, '\\$&')}%` } },
                { email: { [Op.like]: `%${search.replace(/[\\%_]/g, '\\$&')}%` } },
            ];
        }
        const { rows, count } = await User.findAndCountAll({
            where,
            order: [['id', 'ASC']],
            limit,
            offset: (page - 1) * limit,
        });
        return {
            items: rows.map(serializeUser),
            pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
        };
    }

    async getById(id) {
        const user = await User.findByPk(id);
        if (!user) throw ApiError.notFound('Администратор не найден');
        return serializeUser(user);
    }

    async create({ name, email, password, isActive = true }, actorId) {
        const passwordHash = await hashPassword(password);
        return withLockedUsers(actorId, async (transaction) => {
            await checkEmail(email, null, transaction);
            const user = await User.create(
                { name, email, passwordHash, isActive },
                { transaction },
            );
            return serializeUser(user);
        });
    }

    async update(id, data, actorId) {
        const passwordHash =
            data.password === undefined ? undefined : await hashPassword(data.password);
        return withLockedUsers(actorId, async (transaction, users) => {
            const user = await User.scope('withCredentials').findByPk(id, { transaction });
            if (!user) throw ApiError.notFound('Администратор не найден');

            if (data.isActive === false) {
                if (id === actorId) {
                    throw ApiError.conflict('Нельзя отключить свою учётную запись');
                }
                if (user.isActive && users.filter((item) => item.isActive).length <= 1) {
                    throw ApiError.conflict('Нельзя отключить последнего активного администратора');
                }
            }
            if (data.email !== undefined) await checkEmail(data.email, id, transaction);

            const changes = {};
            for (const key of ['name', 'email', 'isActive']) {
                if (data[key] !== undefined) changes[key] = data[key];
            }
            if (passwordHash !== undefined) changes.passwordHash = passwordHash;
            if (
                passwordHash !== undefined ||
                (data.isActive !== undefined && data.isActive !== user.isActive)
            ) {
                changes.tokenVersion = user.tokenVersion + 1;
            }
            await user.update(changes, { transaction });
            return serializeUser(user);
        });
    }

    async delete(id, actorId) {
        return withLockedUsers(actorId, async (transaction, users) => {
            const user = await User.findByPk(id, { transaction });
            if (!user) throw ApiError.notFound('Администратор не найден');
            if (id === actorId) throw ApiError.conflict('Нельзя удалить свою учётную запись');
            if (user.isActive && users.filter((item) => item.isActive).length <= 1) {
                throw ApiError.conflict('Нельзя удалить последнего активного администратора');
            }
            await user.destroy({ transaction });
        });
    }
}

export const userService = new UserService();
