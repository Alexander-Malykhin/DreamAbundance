import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const userPublicAttributes = ['id', 'name', 'email', 'isActive', 'createdAt', 'updatedAt'];

export const serializeUser = (user) => {
    const values = typeof user.get === 'function' ? user.get({ plain: true }) : user;
    return Object.fromEntries(userPublicAttributes.map((key) => [key, values[key]]));
};

export const User = sequelize.define(
    'User',
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: DataTypes.STRING(100), allowNull: false },
        email: { type: DataTypes.STRING(254), allowNull: false },
        passwordHash: { type: DataTypes.STRING(255), allowNull: false },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        tokenVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
        tableName: 'users',
        timestamps: true,
        underscored: true,
        defaultScope: { attributes: userPublicAttributes },
        scopes: {
            withCredentials: {
                attributes: [...userPublicAttributes, 'passwordHash', 'tokenVersion'],
            },
        },
        indexes: [{ name: 'users_email_unique', unique: true, fields: ['email'] }],
    },
);

User.prototype.toJSON = function toJSON() {
    return serializeUser(this);
};
