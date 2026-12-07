import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { env } from './config/env.js';
import { sequelize } from './config/database.js';
import { ApiError } from './errors/ApiError.js';
import './models/index.js';

import { errorMiddleware } from './middlewares/errorMiddleware.js';
import { notFoundMiddleware } from './middlewares/notFoundMiddleware.js';
import { apiRouter } from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', env.trustProxyHops);

app.use(helmet());
app.use(
    cors({
        origin(origin, callback) {
            if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
            return callback(ApiError.forbidden('Источник запроса не разрешён'));
        },
        methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
);
app.use(express.json({ limit: '100kb' }));

app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

app.use(
    '/uploads',
    (req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    },
    express.static(env.uploadDir, {
        dotfiles: 'deny',
        index: false,
        maxAge: '1d',
        setHeaders(res, filePath) {
            const relativePath = path.relative(env.uploadDir, filePath).split(path.sep).join('/');
            const immutable =
                /^products\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(
                    relativePath,
                );
            res.setHeader(
                'Cache-Control',
                immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=86400',
            );
            res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
            res.setHeader('X-Content-Type-Options', 'nosniff');
        },
    }),
);

app.get('/api/health', (req, res) => {
    return res.status(200).json({
        status: 'ok',
    });
});

app.get('/api/ready', async (req, res) => {
    try {
        await sequelize.query('SELECT 1', { retry: { max: 0 } });
        return res.status(200).json({ status: 'ok' });
    } catch {
        return res.status(503).json({ status: 'unavailable' });
    }
});

app.use('/api', apiRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
