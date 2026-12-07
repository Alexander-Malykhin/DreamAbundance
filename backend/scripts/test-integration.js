import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const root = fileURLToPath(new URL('../', import.meta.url));
dotenv.config({ path: path.join(root, '.env.test'), quiet: true });
if (!/^[A-Za-z0-9_]+_test$/.test(process.env.DB_NAME || '')) {
    throw new Error(
        'Создайте .env.test: DB_NAME обязан заканчиваться на _test. Рабочая БД не используется.',
    );
}
process.env.NODE_ENV = 'test';
process.env.RUN_DB_TESTS = 'true';
process.env.JWT_SECRET = 'test-only-secret-for-local-automated-tests-at-least-32-characters';
process.env.DB_LOGGING = 'false';
const { sequelize } = await import('../src/config/database.js');
const { runMigrations } = await import('../src/database/migrations.js');
try {
    await sequelize.authenticate();
    await runMigrations();
} finally {
    await sequelize.close();
}
const child = spawn(
    process.execPath,
    [
        '--import',
        './tests/setup.js',
        '--test',
        '--test-concurrency=1',
        'tests/auth.integration.test.js',
        'tests/products.integration.test.js',
    ],
    { cwd: root, env: process.env, stdio: 'inherit' },
);
child.once('exit', (code) => {
    process.exitCode = code ?? 1;
});
child.once('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
});
