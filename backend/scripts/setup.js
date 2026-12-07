import { randomBytes } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';

const root = fileURLToPath(new URL('../', import.meta.url));
const envPath = path.join(root, '.env');
const example = await readFile(path.join(root, '.env.example'), 'utf8');
let content;
try {
    content = await readFile(envPath, 'utf8');
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
    content = example;
}
const present = dotenv.parse(content);
const defaults = dotenv.parse(example);
for (const [key, value] of Object.entries(defaults)) {
    if (!(key in present)) content += `\n${key}=${JSON.stringify(value)}`;
}
if (!present.JWT_SECRET || present.JWT_SECRET.length < 32) {
    const secret = randomBytes(48).toString('base64url');
    content = content.replace(/^\s*JWT_SECRET\s*=.*$/gm, `JWT_SECRET=${secret}`);
}
await writeFile(envPath, `${content.trimEnd()}\n`, { mode: 0o600 });
const updated = dotenv.parse(content);
await mkdir(path.resolve(root, updated.UPLOAD_DIR || 'uploads', 'products'), { recursive: true });
console.log('.env подготовлен. Существующие настройки MySQL сохранены.');
console.log(
    'Проверьте DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, затем выполните npm run db:migrate.',
);
