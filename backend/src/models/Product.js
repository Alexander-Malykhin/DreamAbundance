import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Product = sequelize.define(
    'Product',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        categoryId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: { notEmpty: true, len: [1, 255] },
        },

        description: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null,
            validate: { len: [0, 5000] },
        },

        ingredients: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
            validate: {
                isIngredientsArray(value) {
                    if (
                        !Array.isArray(value) ||
                        value.length > 50 ||
                        !value.every(
                            (item) =>
                                typeof item === 'string' &&
                                item.trim().length > 0 &&
                                item.length <= 255,
                        )
                    ) {
                        throw new Error('Состав должен содержать не более 50 непустых строк');
                    }
                },
            },
        },

        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                min: 0,
                max: 99999999.99,
            },
        },

        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: 'products',
        timestamps: true,
        underscored: true,
        indexes: [
            { name: 'products_category_id_idx', fields: ['category_id'] },
            { name: 'products_is_active_idx', fields: ['is_active'] },
        ],
    },
);
