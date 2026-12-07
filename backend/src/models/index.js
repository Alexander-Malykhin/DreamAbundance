import { Category } from './Category.js';
import { Product } from './Product.js';
import { ProductImage } from './ProductImage.js';
import { User } from './User.js';

Category.hasMany(Product, {
    foreignKey: 'categoryId',
    as: 'products',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
});

Product.belongsTo(Category, {
    foreignKey: 'categoryId',
    as: 'category',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
});

Product.hasMany(ProductImage, {
    foreignKey: { name: 'productId', allowNull: false },
    as: 'images',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
});

ProductImage.belongsTo(Product, {
    foreignKey: { name: 'productId', allowNull: false },
    as: 'product',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
});

export { Category, Product, ProductImage, User };
