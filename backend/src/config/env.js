import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

if (process.env.NODE_ENV !== 'test') {
    dotenv.config({ path: path.join(projectRoot, '.env'), quiet: true });
}

const booleanEnv = z.enum(['true', 'false']).transform((value) => value === 'true');
const configSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DB_HOST: z.string().min(1).default('127.0.0.1'),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
    DB_NAME: z
        .string()
        .regex(/^[A-Za-z0-9_]+$/)
        .default('dream_abundance'),
    DB_USER: z.string().min(1).default('dream_api'),
    DB_PASSWORD: z.string().default(''),
    DB_LOGGING: booleanEnv.default(false),
    DB_ALLOW_PUBLIC_KEY_RETRIEVAL: booleanEnv.default(false),
    DB_SSL_CA: z.string().default(''),
    DB_SERVER_PUBLIC_KEY: z.string().default(''),
    JWT_SECRET: z
        .string()
        .min(32, 'Выполните npm run setup: нужен JWT_SECRET длиной от 32 символов'),
    JWT_EXPIRES_IN: z
        .string()
        .regex(/^\d+[smhd]$/)
        .default('8h'),
    CORS_ORIGINS: z.string().default('http://127.0.0.1:5173,http://localhost:5173'),
    UPLOAD_DIR: z.string().min(1).default('uploads'),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
});

const result = configSchema.safeParse(process.env);
if (!result.success) {
    const fields = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Проверьте .env:\n${fields.join('\n')}`);
}

const config = result.data;
const loopbackHosts = new Set(['127.0.0.1', 'localhost', '::1']);
if (
    config.DB_ALLOW_PUBLIC_KEY_RETRIEVAL &&
    (config.NODE_ENV === 'production' || !loopbackHosts.has(config.DB_HOST))
) {
    throw new Error(
        'DB_ALLOW_PUBLIC_KEY_RETRIEVAL разрешён только для локального MySQL при разработке.',
    );
}

export const env = Object.freeze({
    nodeEnv: config.NODE_ENV,
    host: config.HOST,
    port: config.PORT,
    dbHost: config.DB_HOST,
    dbPort: config.DB_PORT,
    dbName: config.DB_NAME,
    dbUser: config.DB_USER,
    dbPassword: config.DB_PASSWORD,
    dbLogging: config.DB_LOGGING,
    dbAllowPublicKeyRetrieval: config.DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
    dbSslCa: config.DB_SSL_CA ? path.resolve(projectRoot, config.DB_SSL_CA) : '',
    dbServerPublicKey: config.DB_SERVER_PUBLIC_KEY
        ? path.resolve(projectRoot, config.DB_SERVER_PUBLIC_KEY)
        : '',
    jwtSecret: config.JWT_SECRET,
    jwtExpiresIn: config.JWT_EXPIRES_IN,
    corsOrigins: config.CORS_ORIGINS.split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    uploadDir: path.resolve(projectRoot, config.UPLOAD_DIR),
    trustProxyHops: config.TRUST_PROXY_HOPS,
});
