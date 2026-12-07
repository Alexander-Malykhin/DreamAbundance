import { DataTypes, QueryTypes } from 'sequelize';

const timestamps = () => ({
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
});
const id = () => ({
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
});
const tableOptions = { engine: 'InnoDB', charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' };

const ensureIndex = async (queryInterface, table, fields, name, unique = false) => {
    const indexes = await queryInterface.showIndex(table);
    const present = indexes.some(
        (index) =>
            Boolean(index.unique) === unique &&
            index.fields.length === fields.length &&
            index.fields.every((field, position) => field.attribute === fields[position]),
    );
    if (!present) await queryInterface.addIndex(table, fields, { name, unique });
};

const ensureForeignKey = async (queryInterface, table, column, target, name, onDelete) => {
    const constraints = await queryInterface.sequelize.query(
        `
        SELECT k.CONSTRAINT_NAME AS name, k.REFERENCED_TABLE_NAME AS target,
               k.REFERENCED_COLUMN_NAME AS targetColumn,
               r.DELETE_RULE AS deleteRule, r.UPDATE_RULE AS updateRule
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
        JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS r
          ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
         AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME AND r.TABLE_NAME = k.TABLE_NAME
        WHERE k.CONSTRAINT_SCHEMA = DATABASE() AND k.TABLE_NAME = :table
          AND k.COLUMN_NAME = :column AND k.REFERENCED_TABLE_NAME IS NOT NULL
    `,
        { replacements: { table, column }, type: QueryTypes.SELECT },
    );

    const matches = constraints.find(
        (constraint) =>
            constraint.target === target &&
            constraint.targetColumn === 'id' &&
            (constraint.deleteRule === onDelete ||
                (onDelete === 'RESTRICT' && constraint.deleteRule === 'NO ACTION')) &&
            constraint.updateRule === 'CASCADE',
    );
    if (matches) return;
    for (const constraint of constraints) {
        await queryInterface.removeConstraint(table, constraint.name);
    }
    await queryInterface.addConstraint(table, {
        fields: [column],
        type: 'foreign key',
        name,
        references: { table: target, field: 'id' },
        onDelete,
        onUpdate: 'CASCADE',
    });
};

const assertRequiredColumns = async (queryInterface, table, columns) => {
    const description = await queryInterface.describeTable(table);
    for (const column of columns) {
        if (!description[column]) {
            throw new Error(
                `В существующей таблице ${table} нет ${column}. Нужна проверка структуры перед миграцией.`,
            );
        }
    }
    return description;
};

export const name = '001-admin-catalog';

// MySQL DDL фиксируется отдельно. Каждый шаг допускает безопасный повтор после сбоя.
export const up = async ({ queryInterface }) => {
    const db = queryInterface.sequelize;
    const tables = new Set(await queryInterface.showAllTables());

    if (tables.has('categories')) {
        await assertRequiredColumns(queryInterface, 'categories', [
            'id',
            'name',
            'created_at',
            'updated_at',
        ]);
        const duplicates = await db.query(
            'SELECT name FROM categories GROUP BY name HAVING COUNT(*) > 1 LIMIT 1',
            { type: QueryTypes.SELECT },
        );
        if (duplicates.length) {
            throw new Error(
                'В categories есть одинаковые названия. Устраните дубликаты перед миграцией; записи не удалены.',
            );
        }
    }

    if (tables.has('products')) {
        const columns = await assertRequiredColumns(queryInterface, 'products', [
            'id',
            'category_id',
            'name',
            'price',
            'created_at',
            'updated_at',
        ]);
        if (tables.has('categories')) {
            const orphans = await db.query(
                `
                SELECT p.id FROM products p LEFT JOIN categories c ON c.id = p.category_id
                WHERE c.id IS NULL LIMIT 1
            `,
                { type: QueryTypes.SELECT },
            );
            if (orphans.length)
                throw new Error(
                    'В products есть товар без существующей категории. Сначала исправьте category_id.',
                );
        }
        if (columns.ingredients) {
            const invalid = await db.query(
                `
                SELECT id FROM products WHERE ingredients IS NOT NULL
                  AND JSON_TYPE(ingredients) <> 'ARRAY' LIMIT 1
            `,
                { type: QueryTypes.SELECT },
            );
            if (invalid.length)
                throw new Error(
                    'products.ingredients должен содержать JSON-массив. Исправьте существующие данные.',
                );
        }
    }

    if (!tables.has('categories')) {
        await queryInterface.createTable(
            'categories',
            {
                id: id(),
                name: { type: DataTypes.STRING(255), allowNull: false },
                ...timestamps(),
            },
            tableOptions,
        );
    }
    await ensureIndex(queryInterface, 'categories', ['name'], 'categories_name_unique', true);

    if (!tables.has('products')) {
        await queryInterface.createTable(
            'products',
            {
                id: id(),
                category_id: { type: DataTypes.INTEGER, allowNull: false },
                name: { type: DataTypes.STRING(255), allowNull: false },
                description: { type: DataTypes.TEXT, allowNull: true },
                ingredients: { type: DataTypes.JSON, allowNull: false },
                price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
                is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
                ...timestamps(),
            },
            tableOptions,
        );
    } else {
        const columns = await queryInterface.describeTable('products');
        if (!columns.description) {
            await queryInterface.addColumn('products', 'description', {
                type: DataTypes.TEXT,
                allowNull: true,
            });
        }
        if (!columns.ingredients) {
            await queryInterface.addColumn('products', 'ingredients', {
                type: DataTypes.JSON,
                allowNull: true,
            });
        }
        await db.query('UPDATE products SET ingredients = JSON_ARRAY() WHERE ingredients IS NULL');
        if (!columns.ingredients || columns.ingredients.allowNull) {
            await queryInterface.changeColumn('products', 'ingredients', {
                type: DataTypes.JSON,
                allowNull: false,
            });
        }
        if (!columns.is_active) {
            await queryInterface.addColumn('products', 'is_active', {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            });
        } else if (columns.is_active.allowNull) {
            await db.query('UPDATE products SET is_active = 1 WHERE is_active IS NULL');
            await queryInterface.changeColumn('products', 'is_active', {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            });
        }
    }
    await ensureIndex(queryInterface, 'products', ['category_id'], 'products_category_id_idx');
    await ensureIndex(queryInterface, 'products', ['is_active'], 'products_is_active_idx');
    await ensureForeignKey(
        queryInterface,
        'products',
        'category_id',
        'categories',
        'products_category_fk',
        'RESTRICT',
    );

    if (!tables.has('product_images')) {
        await queryInterface.createTable(
            'product_images',
            {
                id: id(),
                product_id: { type: DataTypes.INTEGER, allowNull: false },
                path: { type: DataTypes.STRING(255), allowNull: false },
                is_main: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
                sort: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
                ...timestamps(),
            },
            tableOptions,
        );
    }
    await ensureIndex(
        queryInterface,
        'product_images',
        ['path'],
        'product_images_path_unique',
        true,
    );
    await ensureIndex(
        queryInterface,
        'product_images',
        ['product_id', 'sort'],
        'product_images_product_sort',
    );
    await ensureForeignKey(
        queryInterface,
        'product_images',
        'product_id',
        'products',
        'product_images_product_fk',
        'CASCADE',
    );

    if (!tables.has('users')) {
        await queryInterface.createTable(
            'users',
            {
                id: id(),
                name: { type: DataTypes.STRING(100), allowNull: false },
                email: { type: DataTypes.STRING(254), allowNull: false },
                password_hash: { type: DataTypes.STRING(255), allowNull: false },
                is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
                token_version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
                ...timestamps(),
            },
            tableOptions,
        );
    }
    await ensureIndex(queryInterface, 'users', ['email'], 'users_email_unique', true);
};
