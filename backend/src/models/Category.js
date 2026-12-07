import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Category = sequelize.define(
    'Category',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: 'categories_name_unique',
            validate: { notEmpty: true },
        },
    },
    {
        tableName: 'categories',
        timestamps: true,
        underscored: true,
    },
);
