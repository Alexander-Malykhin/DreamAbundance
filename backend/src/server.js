import app from './app.js';
import { sequelize } from './config/database.js';
import { env } from './config/env.js';
import { assertMigrationsApplied } from './database/migrations.js';
import { mkdir } from 'node:fs/promises';
import './models/index.js';

const startServer = async () => {
    try {
        await sequelize.authenticate();

        console.log('Database connected successfully');

        await assertMigrationsApplied();
        await mkdir(env.uploadDir, { recursive: true });

        const server = app.listen(env.port, env.host, () => {
            console.log(`Server is running on http://${env.host}:${env.port}`);
        });
        server.on('error', async (error) => {
            console.error(`HTTP server startup error: ${error.message}`);
            await sequelize.close();
            process.exitCode = 1;
        });

        let stopping = false;
        const shutdown = () => {
            if (stopping) return;
            stopping = true;
            const timeout = setTimeout(() => process.exit(1), 10000).unref();
            server.close(async () => {
                try {
                    await sequelize.close();
                } finally {
                    clearTimeout(timeout);
                }
            });
        };
        process.once('SIGINT', shutdown);
        process.once('SIGTERM', shutdown);
    } catch (error) {
        console.error(`Server startup error: ${error.message}`);
        await sequelize.close();
        process.exitCode = 1;
    }
};

startServer();
