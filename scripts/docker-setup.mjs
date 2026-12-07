import { randomBytes, generateKeyPairSync, createPublicKey } from 'node:crypto';
import { readFile, writeFile, mkdir, access, chmod, rename, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = new URL('../', import.meta.url);
const envFile = new URL('.env', root);
const secretDirectory = new URL('.secrets/', root);
const privateFile = new URL('mysql-private.pem', secretDirectory);
const publicFile = new URL('mysql-public.pem', secretDirectory);
const secretNames = ['DB_PASSWORD', 'DB_ROOT_PASSWORD', 'JWT_SECRET', 'DEV_JWT_SECRET'];
const exists = async (file) => {
    try {
        await access(file);
        return true;
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return false;
    }
};

function fillMissingSecrets(contents) {
    const parsed = parseEnv(contents);
    const edits = [];
    const missing = [];
    const filled = [];
    const newline = contents.includes('\r\n') ? '\r\n' : '\n';

    for (const name of secretNames) {
        const pattern = new RegExp(
            `^([\\t \\uFEFF]*(?:export[\\t ]+)?${name}[\\t ]*=)([^\\r\\n]*)`,
            'gm',
        );
        const assignments = [...contents.matchAll(pattern)];
        if (assignments.length > 1) {
            throw new Error(
                `${name} is assigned more than once in .env. Keep one assignment, then run setup again; no values were changed.`,
            );
        }

        const assignment = assignments[0];
        if (!assignment) {
            if (Object.hasOwn(parsed, name)) {
                throw new Error(`Cannot safely locate ${name} in .env. Use one NAME=value line.`);
            }
            missing.push(name);
            continue;
        }
        if (!Object.hasOwn(parsed, name)) {
            throw new Error(
                `Cannot safely parse ${name} in .env. Check quotes and use one NAME=value line; no values were changed.`,
            );
        }

        const raw = assignment[2];
        const empty = raw.match(/^([\t ]*)(?:(?:''|"")([\t ]*))?(#[^\r\n]*)?$/);
        if (!empty) continue;
        // An unquoted # without preceding whitespace can be part of a Compose value.
        if (empty[3] && !empty[1] && !empty[2]) continue;
        // A multiline quoted value may contain a line that resembles an assignment.
        if (parsed[name] !== '') {
            throw new Error(`Ambiguous ${name} assignment in .env; no values were changed.`);
        }
        const comment = empty[3] ? ` ${empty[3]}` : '';
        edits.push({
            start: assignment.index,
            end: assignment.index + assignment[0].length,
            replacement: `${assignment[1]}${empty[1]}${randomBytes(48).toString('base64url')}${comment}`,
        });
        filled.push(name);
    }

    let updated = contents;
    for (const edit of edits.sort((a, b) => b.start - a.start)) {
        updated = updated.slice(0, edit.start) + edit.replacement + updated.slice(edit.end);
    }
    for (const name of missing) {
        if (updated && !updated.endsWith('\n')) updated += newline;
        updated += `${name}=${randomBytes(48).toString('base64url')}${newline}`;
        filled.push(name);
    }
    return { contents: updated, filled };
}

async function prepareEnv() {
    const existing = await exists(envFile);
    const original = await readFile(existing ? envFile : new URL('.env.example', root));
    const updated = fillMissingSecrets(original.toString('utf8'));
    if (!existing) {
        await writeFile(envFile, updated.contents, { flag: 'wx', mode: 0o600 });
        console.log('Created .env with unique local credentials.');
        return;
    }
    if (!updated.filled.length) {
        console.log('Kept existing .env and credentials.');
        return;
    }

    const suffix = `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(6).toString('hex')}`;
    const backupName = `.env.backup-${suffix}`;
    const backupFile = new URL(backupName, root);
    const temporaryFile = new URL(`.env.setup-${suffix}.tmp`, root);
    await writeFile(backupFile, original, { flag: 'wx', mode: 0o600 });
    try {
        await writeFile(temporaryFile, updated.contents, { flag: 'wx', mode: 0o600 });
        if (!(await readFile(envFile)).equals(original)) {
            throw new Error(
                '.env changed during setup. Run setup again; the current file was kept.',
            );
        }
        await rename(temporaryFile, envFile);
    } finally {
        await unlink(temporaryFile).catch((error) => {
            if (error.code !== 'ENOENT') throw error;
        });
    }
    console.log(`Filled empty/missing settings: ${updated.filled.join(', ')}.`);
    console.log(`Kept all existing non-empty values. Backup: ${backupName}`);
    console.log(
        'If a MySQL volume already exists, use its existing passwords in .env; setup does not change database passwords.',
    );
}

try {
    await prepareEnv();

    await mkdir(secretDirectory, { recursive: true, mode: 0o700 });
    const [hasPrivate, hasPublic] = await Promise.all([exists(privateFile), exists(publicFile)]);
    if (hasPrivate !== hasPublic) {
        throw new Error(
            'The MySQL RSA key pair is incomplete. Restore the missing matching key from backup.',
        );
    }
    if (!hasPrivate) {
        const { privateKey, publicKey } = generateKeyPairSync('rsa', {
            modulusLength: 2048,
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
            publicKeyEncoding: { type: 'spki', format: 'pem' },
        });
        await writeFile(privateFile, privateKey, { flag: 'wx', mode: 0o600 });
        await writeFile(publicFile, publicKey, { flag: 'wx', mode: 0o644 });
        console.log('Created the MySQL RSA key pair in .secrets/.');
    } else {
        const [privateKey, publicKey] = await Promise.all([
            readFile(privateFile, 'utf8'),
            readFile(publicFile, 'utf8'),
        ]);
        const derived = createPublicKey(privateKey).export({
            type: 'spki',
            format: 'pem',
        });
        const supplied = createPublicKey(publicKey).export({
            type: 'spki',
            format: 'pem',
        });
        if (derived !== supplied)
            throw new Error('MySQL private/public keys do not match. Restore a matching pair.');
        console.log('Kept and verified the existing MySQL RSA key pair.');
    }
    if (process.platform !== 'win32') {
        await chmod(envFile, 0o600);
        await chmod(secretDirectory, 0o700);
        await chmod(privateFile, 0o600);
        await chmod(publicFile, 0o644);
    }
    console.log(`Ready: cd ${fileURLToPath(root)}`);
    console.log('Run docker compose up -d --build. Existing volumes are preserved.');
} catch (error) {
    console.error(`Docker setup failed: ${error.message}`);
    process.exitCode = 1;
}
