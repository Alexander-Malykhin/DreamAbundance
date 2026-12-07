import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, openSync, closeSync, renameSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const frontend = resolve(root, 'frontend');
const backend = resolve(root, 'backend');
const command = process.argv[2];
const npm = process.env.npm_execpath;
const children = new Set();
const run = (file, args, options = {}) => {
    const result = spawnSync(file, args, { cwd: root, stdio: 'inherit', ...options });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${file} exited with code ${result.status}`);
};
const node = (args, options) => run(process.execPath, args, options);
const task = (directory, args, options = {}) => {
    if (!npm) throw new Error('Use npm run <command> from the project root.');
    node([npm, ...args], { cwd: directory, ...options });
};
const setup = () => node([resolve(root, 'scripts/docker-setup.mjs')]);
const config = () => parseEnv(readFileSync(resolve(root, '.env'), 'utf8'));
const devProject = () => `${config().COMPOSE_PROJECT_NAME || 'dream-abundance'}-dev`;
const compose = (args, mode = 'prod') => {
    const flags = mode === 'prod' ? [] : ['-p', devProject(), '-f', 'compose.yaml', '-f', mode === 'local' ? 'compose.local.yaml' : 'compose.dev.yaml'];
    run('docker', ['compose', ...flags, ...args], {
        env: { ...process.env, DEV_UID: process.env.DEV_UID || String(process.getuid?.() ?? 1000), DEV_GID: process.env.DEV_GID || String(process.getgid?.() ?? 1000) },
    });
};
const localEnv = () => {
    const cfg = config();
    const external = cfg.LOCAL_DB_MODE === 'external';
    mkdirSync(resolve(backend, 'uploads'), { recursive: true });
    return {
        ...process.env,
        NODE_ENV: 'development', HOST: '127.0.0.1', PORT: '3000',
        DB_HOST: external ? cfg.LOCAL_DB_HOST || '127.0.0.1' : '127.0.0.1',
        DB_PORT: cfg.LOCAL_DB_PORT || (external ? '3306' : '3307'),
        DB_NAME: (external && cfg.LOCAL_DB_NAME) || cfg.DB_NAME || 'dream_abundance',
        DB_USER: (external && cfg.LOCAL_DB_USER) || cfg.DB_USER || 'dream_api',
        DB_PASSWORD: external ? cfg.LOCAL_DB_PASSWORD ?? cfg.DB_PASSWORD : cfg.DB_PASSWORD,
        JWT_SECRET: cfg.DEV_JWT_SECRET,
        JWT_EXPIRES_IN: cfg.JWT_EXPIRES_IN || '8h', DB_LOGGING: 'false',
        DB_ALLOW_PUBLIC_KEY_RETRIEVAL: external ? cfg.LOCAL_DB_ALLOW_PUBLIC_KEY_RETRIEVAL || 'false' : 'false',
        DB_SSL_CA: external && cfg.LOCAL_DB_SSL_CA ? resolve(root, cfg.LOCAL_DB_SSL_CA) : '',
        DB_SERVER_PUBLIC_KEY: external
            ? (cfg.LOCAL_DB_SERVER_PUBLIC_KEY ? resolve(root, cfg.LOCAL_DB_SERVER_PUBLIC_KEY) : '')
            : resolve(root, '.secrets/mysql-public.pem'),
        CORS_ORIGINS: 'http://127.0.0.1:5173,http://localhost:5173',
        UPLOAD_DIR: resolve(backend, 'uploads'), TRUST_PROXY_HOPS: '0',
    };
};
const startDb = () => {
    setup();
    if (config().LOCAL_DB_MODE === 'external') return;
    if (config().LOCAL_DB_MODE && config().LOCAL_DB_MODE !== 'docker') {
        throw new Error('LOCAL_DB_MODE must be docker or external.');
    }
    // Stop containerized dev applications before using the same dev DB locally.
    compose(['stop', 'frontend', 'api'], 'local');
    compose(['up', '-d', '--wait', '--wait-timeout', '120', 'mysql'], 'local');
};
const migrate = () => node(['scripts/migrate.js'], { cwd: backend, env: localEnv() });
const backup = () => {
    const directory = resolve(root, 'backups');
    mkdirSync(directory, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const output = resolve(directory, `mysql-${stamp}.sql`);
    const temporary = `${output}.tmp`;
    const fd = openSync(temporary, 'wx', 0o600);
    let complete = false;
    try {
        run('docker', ['compose', 'exec', '-T', 'mysql', 'sh', '-c',
            'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump --single-transaction --no-tablespaces --set-gtid-purged=OFF --user="$MYSQL_USER" --databases "$MYSQL_DATABASE"'],
            { stdio: ['ignore', fd, 'inherit'] });
        complete = true;
    } finally {
        closeSync(fd);
        if (!complete) unlinkSync(temporary);
    }
    renameSync(temporary, output);
    console.log(`Database backup: ${output}`);
};
const stopChildren = () => {
    for (const child of children) {
        if (child.exitCode !== null) continue;
        if (process.platform === 'win32') {
            spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
        } else child.kill('SIGTERM');
    }
};
const launch = (args, cwd, env = process.env) => {
    const child = spawn(process.execPath, args, { cwd, env, stdio: 'inherit' });
    children.add(child);
    child.once('error', (error) => { console.error(error.message); process.exitCode = 1; stopChildren(); });
    child.once('exit', (code) => { children.delete(child); if (code) process.exitCode = code; stopChildren(); });
};
try {
    switch (command) {
        case 'setup': setup(); task(frontend, ['ci']); task(backend, ['ci']); break;
        case 'dev':
        case 'dev:backend':
            startDb(); migrate();
            process.once('SIGINT', stopChildren); process.once('SIGTERM', stopChildren);
            launch(['--watch', 'src/server.js'], backend, localEnv());
            if (command === 'dev') launch(['node_modules/vite/bin/vite.js'], frontend);
            break;
        case 'dev:frontend': task(frontend, ['run', 'dev']); break;
        case 'build': {
            const cfg = config();
            task(frontend, ['run', 'build'], { env: { ...process.env, VITE_SITE_URL: cfg.VITE_SITE_URL || '', CATALOG_SNAPSHOT_FILE: cfg.CATALOG_SNAPSHOT_FILE || 'deploy/catalog.snapshot.json' } });
            task(frontend, ['run', 'check']); break;
        }
        case 'db:migrate': startDb(); migrate(); break;
        case 'db:backup': backup(); break;
        case 'admin:create': startDb(); migrate(); node(['scripts/create-admin.js'], { cwd: backend, env: localEnv() }); break;
        case 'catalog:snapshot': task(frontend, ['run', 'catalog:snapshot']); break;
        case 'docker:dev': setup(); mkdirSync(resolve(backend, 'uploads'), { recursive: true }); compose(['up', '-d', '--build', '--wait', '--wait-timeout', '300'], 'dev'); break;
        case 'docker:prod': setup(); compose(['up', '-d', '--build', '--wait', '--wait-timeout', '240']); break;
        case 'docker:stop': compose(['down']); break;
        case 'docker:dev:stop': compose(['down'], 'dev'); break;
        case 'docker:logs': compose(['logs', '-f']); break;
        case 'docker:dev:logs': compose(['logs', '-f'], 'dev'); break;
        case 'docker:admin': compose(['exec', 'api', 'npm', 'run', 'admin:create']); break;
        case 'docker:dev:admin': compose(['exec', 'api', 'npm', 'run', 'admin:create'], 'dev'); break;
        case 'docker:smoke': node([resolve(root, 'scripts/docker-smoke.mjs')]); break;
        case 'test': case 'lint': case 'lint:fix': case 'format': case 'format:check':
            task(frontend, ['run', command]); task(backend, ['run', command]); break;
        case 'check':
            for (const dir of [frontend, backend]) { task(dir, ['run', 'lint']); task(dir, ['run', 'format:check']); task(dir, ['test']); }
            node([resolve(root, 'scripts/project.mjs'), 'build']); break;
        default: throw new Error(`Unknown command: ${command}`);
    }
} catch (error) { console.error(error.message); process.exitCode = 1; stopChildren(); }
