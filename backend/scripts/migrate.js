import { sequelize } from '../src/config/database.js';
import { migrationStatus, runMigrations } from '../src/database/migrations.js';

try {
    await sequelize.authenticate();
    if (process.argv.includes('--status')) {
        console.table(await migrationStatus());
    } else {
        await runMigrations();
        console.log('База данных готова. Существующие записи сохранены.');
    }
} catch (error) {
    console.error(`Миграция остановлена: ${error.message}`);
    process.exitCode = 1;
} finally {
    await sequelize.close();
}
