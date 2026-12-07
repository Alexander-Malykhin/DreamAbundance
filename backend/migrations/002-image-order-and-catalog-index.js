import { DataTypes, QueryTypes } from 'sequelize';

export const name = '002-image-order-and-catalog-index';

export const up = async ({ queryInterface }) => {
    const db = queryInterface.sequelize;

    // Keep the existing visual order, but normalize it to 1..N for each product.
    // This transaction can safely run again if the process stops before SequelizeMeta is written.
    await db.transaction(async (transaction) => {
        const images = await db.query(
            'SELECT id, product_id FROM product_images ORDER BY product_id, is_main DESC, sort, id FOR UPDATE',
            { type: QueryTypes.SELECT, transaction },
        );
        let productId = null;
        let position = 0;
        for (const image of images) {
            if (productId !== image.product_id) {
                productId = image.product_id;
                position = 0;
            }
            position += 1;
            await db.query(
                'UPDATE product_images SET sort = :sort, is_main = :isMain WHERE id = :id',
                {
                    replacements: { sort: position, isMain: position === 1, id: image.id },
                    transaction,
                },
            );
        }
    });

    await queryInterface.changeColumn('product_images', 'sort', {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
    });

    const indexes = await queryInterface.showIndex('products');
    if (!indexes.some((index) => index.name === 'products_public_category_idx')) {
        await queryInterface.addIndex('products', ['is_active', 'category_id', 'id'], {
            name: 'products_public_category_idx',
        });
    }
};
