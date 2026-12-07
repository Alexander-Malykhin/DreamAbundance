import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { sequelize } from '../src/config/database.js';
import { User, serializeUser } from '../src/models/User.js';
import { hashPassword } from '../src/utils/password.js';
import { createUserSchema } from '../src/validators/userValidator.js';

const promptSecret = (label) =>
    new Promise((resolve, reject) => {
        if (!stdin.isTTY)
            return reject(new Error('Для неинтерактивного запуска задайте ADMIN_PASSWORD'));
        stdout.write(label);
        let value = '';
        const wasRaw = stdin.isRaw;
        stdin.setRawMode(true);
        stdin.resume();
        const finish = (error) => {
            stdin.off('data', onData);
            stdin.setRawMode(Boolean(wasRaw));
            stdin.pause();
            stdout.write('\n');
            if (error) reject(error);
            else resolve(value);
        };
        const onData = (chunk) => {
            for (const character of chunk.toString('utf8')) {
                if (character === '\u0003') return finish(new Error('Создание отменено'));
                if (character === '\r' || character === '\n') return finish();
                if (character === '\u007f' || character === '\b')
                    value = [...value].slice(0, -1).join('');
                else if (character >= ' ') value += character;
            }
        };
        stdin.on('data', onData);
    });

try {
    await sequelize.authenticate();
    if (await User.count())
        throw new Error(
            'Администратор уже создан. Новых пользователей добавляйте через /api/users',
        );

    let name = process.env.ADMIN_NAME;
    let email = process.env.ADMIN_EMAIL;
    let password = process.env.ADMIN_PASSWORD;
    if (!name || !email) {
        if (!stdin.isTTY)
            throw new Error(
                'Задайте ADMIN_NAME, ADMIN_EMAIL и ADMIN_PASSWORD для неинтерактивного запуска',
            );
        const prompt = createInterface({ input: stdin, output: stdout });
        name ||= await prompt.question('Имя администратора: ');
        email ||= await prompt.question('Email администратора: ');
        prompt.close();
    }
    if (!password) {
        password = await promptSecret('Пароль (минимум 12 символов, ввод скрыт): ');
        const confirmation = await promptSecret('Повторите пароль: ');
        if (password !== confirmation) throw new Error('Пароли не совпадают');
    }
    const data = createUserSchema.parse({ name, email, password });
    const passwordHash = await hashPassword(data.password);
    const created = await sequelize.transaction(async (transaction) => {
        const rows = await User.findAll({ transaction, lock: transaction.LOCK.UPDATE });
        if (rows.length)
            throw new Error('Администратор уже создан. Повторный запуск ничего не меняет');
        return User.create(
            {
                name: data.name,
                email: data.email,
                passwordHash,
                isActive: true,
            },
            { transaction },
        );
    });
    console.log(`Администратор создан: ${serializeUser(created).email}`);
    console.log('Войдите через POST /api/auth/login. Пароль не сохраняется в исходниках.');
} catch (error) {
    const message = error.issues?.map((issue) => issue.message).join('; ') ?? error.message;
    console.error(`Не удалось создать администратора: ${message}`);
    process.exitCode = 1;
} finally {
    await sequelize.close();
}
