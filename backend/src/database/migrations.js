import { createHash } from 'node:crypto';
import { DataTypes, QueryTypes } from 'sequelize';
import * as initial from '../../migrations/001-admin-catalog.js';
import * as imageOrder from '../../migrations/002-image-order-and-catalog-index.js';
import { sequelize } from '../config/database.js';
import { env } from '../config/env.js';

const migrations = [initial, imageOrder];

export const migrationStatus = async () => {
    const tables = await sequelize.getQueryInterface().showAllTables();

    const metaTableExists = tables.some((table) => table.toLowerCase() === 'sequelizemeta');

    const applied = metaTableExists
        ? await sequelize.query('SELECT name FROM `SequelizeMeta`', {
              type: QueryTypes.SELECT,
          })
        : [];

    return migrations.map((migration) => ({
        name: migration.name,
        applied: applied.some((record) => record.name === migration.name),
    }));
};

export const assertMigrationsApplied = async () => {
    const pending = (await migrationStatus()).filter((migration) => !migration.applied);
    if (pending.length)
        throw new Error('Структура БД не готова. Выполните npm run db:migrate перед запуском.');
};

export const runMigrations = async ({ log = console.log } = {}) => {
    const queryInterface = sequelize.getQueryInterface();
    const connection = await sequelize.connectionManager.getConnection();
    const lockName = `dream:migrate:${createHash('sha256').update(env.dbName).digest('hex').slice(0, 40)}`;
    let locked = false;
    try {
        const [rows] = await connection
            .promise()
            .execute('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
        locked = Number(rows[0].acquired) === 1;
        if (!locked)
            throw new Error('Другая миграция уже выполняется. Повторите после её завершения.');

        const tables = await queryInterface.showAllTables();
        if (!tables.some((table) => table.toLowerCase() === 'sequelizemeta')) {
            await queryInterface.createTable(
                'SequelizeMeta',
                {
                    name: { type: DataTypes.STRING(255), allowNull: false, primaryKey: true },
                },
                { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
            );
        }

        for (const migration of migrations) {
            const [record] = await sequelize.query(
                'SELECT name FROM `SequelizeMeta` WHERE name = :name',
                {
                    replacements: { name: migration.name },
                    type: QueryTypes.SELECT,
                },
            );
            if (record) continue;
            await migration.up({ queryInterface });
            await queryInterface.bulkInsert('SequelizeMeta', [{ name: migration.name }]);
            log(`Миграция выполнена: ${migration.name}`);
        }
    } finally {
        if (locked) await connection.promise().execute('SELECT RELEASE_LOCK(?)', [lockName]);
        await sequelize.connectionManager.releaseConnection(connection);
    }
};
