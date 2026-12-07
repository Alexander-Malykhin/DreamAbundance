import { readFileSync } from 'node:fs';
import { Sequelize } from 'sequelize';
import { env } from './env.js';

const dialectOptions = { connectTimeout: 10000 };

if (env.dbSslCa) {
    dialectOptions.ssl = {
        ca: readFileSync(env.dbSslCa, 'utf8'),
        rejectUnauthorized: true,
    };
} else if (env.dbServerPublicKey) {
    dialectOptions.serverPublicKey = readFileSync(env.dbServerPublicKey, 'utf8');
} else if (env.dbAllowPublicKeyRetrieval) {
    dialectOptions.allowPublicKeyRetrieval = true;
}

export const sequelize = new Sequelize(env.dbName, env.dbUser, env.dbPassword, {
    host: env.dbHost,
    port: env.dbPort,
    dialect: 'mysql',
    dialectOptions,
    timezone: '+00:00',
    logging: env.dbLogging ? console.log : false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
});
