import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ProductImage = sequelize.define(
    'ProductImage',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        productId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        path: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
        },
        isMain: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        sort: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1,
            validate: { min: 1 },
        },
    },
    {
        tableName: 'product_images',
        timestamps: true,
        underscored: true,
        indexes: [{ name: 'product_images_product_sort', fields: ['product_id', 'sort'] }],
    },
);
