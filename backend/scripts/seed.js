import { sequelize } from '../src/config/database.js';
import { assertMigrationsApplied } from '../src/database/migrations.js';
import { Category, Product } from '../src/models/index.js';

try {
    await assertMigrationsApplied();
    await sequelize.transaction(async (transaction) => {
        const [coffee] = await Category.findOrCreate({ where: { name: 'Кофе' }, transaction });
        const [desserts] = await Category.findOrCreate({ where: { name: 'Десерты' }, transaction });
        const examples = [
            {
                categoryId: coffee.id,
                name: 'Карамельный латте',
                price: '350.00',
                description: 'Кофейный напиток с карамельным сиропом',
                ingredients: ['Эспрессо', 'Молоко', 'Карамельный сироп'],
                isActive: true,
            },
            {
                categoryId: desserts.id,
                name: 'Чизкейк',
                price: '390.00',
                description: 'Классический сливочный десерт',
                ingredients: ['Сливочный сыр', 'Печенье', 'Сливки'],
                isActive: true,
            },
        ];
        for (const data of examples) {
            await Product.findOrCreate({
                where: { categoryId: data.categoryId, name: data.name },
                defaults: data,
                transaction,
            });
        }
    });
    console.log('Демонстрационные категории и товары добавлены; существующие записи не изменены.');
} catch (error) {
    console.error(`Не удалось добавить примеры: ${error.message}`);
    process.exitCode = 1;
} finally {
    await sequelize.close();
}
