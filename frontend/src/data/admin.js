import mainIcon from '@assets/admin/main.svg';
import coffeIcon from '@assets/admin/coffee.svg';
import categoriesIcon from '@assets/admin/categories.svg';
import adminIcon from '@assets/admin/admin.svg';
import settingIcon from '@assets/admin/settings.svg';

export const navigation = [
    {
        name: 'Обзор',
        route: 'admin-dashboard',
        icon: mainIcon,
    },
    {
        name: 'Товары',
        route: 'admin-products',
        icon: coffeIcon,
    },
    {
        name: 'Категории',
        route: 'admin-categories',
        icon: categoriesIcon,
    },
    {
        name: 'Администраторы',
        route: 'admin-users',
        icon: adminIcon,
    },
    {
        name: 'Мой профиль',
        route: 'admin-profile',
        icon: settingIcon,
    },
];
