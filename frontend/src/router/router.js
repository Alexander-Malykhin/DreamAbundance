import { createRouter, createMemoryHistory, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.js';
import HomePage from '@pages/HomePage.vue';

const routes = [
    {
        path: '/',
        name: 'home',
        component: HomePage,
    },
    {
        path: '/admin/login',
        name: 'admin-login',
        component: () => import('@pages/admin/LoginPage.vue'),
        meta: {
            guestOnly: true,
            title: 'Вход в панель управления',
        },
    },
    {
        path: '/admin',
        component: () => import('@/layouts/AdminLayout.vue'),
        redirect: { name: 'admin-dashboard' },
        meta: {
            requiresAuth: true,
        },
        children: [
            {
                path: 'dashboard',
                name: 'admin-dashboard',
                component: () => import('@pages/admin/DashboardPage.vue'),
                meta: {
                    title: 'Обзор',
                },
            },
            {
                path: 'products',
                name: 'admin-products',
                component: () => import('@pages/admin/ProductsPage.vue'),
                meta: {
                    title: 'Товары',
                },
            },
            {
                path: 'products/create',
                name: 'admin-product-create',
                component: () => import('@pages/admin/ProductCreatePage.vue'),
                meta: {
                    title: 'Новый товар',
                },
            },
            {
                path: 'products/:id/edit',
                name: 'admin-product-edit',
                component: () => import('@pages/admin/ProductEditPage.vue'),
                meta: {
                    title: 'Редактирование товара',
                },
            },
            {
                path: 'categories',
                name: 'admin-categories',
                component: () => import('@pages/admin/CategoriesPage.vue'),
                meta: {
                    title: 'Категории',
                },
            },
            {
                path: 'users',
                name: 'admin-users',
                component: () => import('@pages/admin/UsersPage.vue'),
                meta: {
                    title: 'Администраторы',
                },
            },
            {
                path: 'profile',
                name: 'admin-profile',
                component: () => import('@pages/admin/ProfilePage.vue'),
                meta: {
                    title: 'Мой профиль',
                },
            },
        ],
    },
];

export function createAppRouter(server = false) {
    const router = createRouter({
        history: server ? createMemoryHistory() : createWebHistory(),
        routes,
    });

    if (!server) {
        const publicTitle = window.location.pathname.startsWith('/admin')
            ? 'Мечта изобилия'
            : document.title;
        const robots = document.querySelector('meta[name="robots"]');
        router.afterEach((to, _from, failure) => {
            if (failure) return;
            document.title = to.meta.title ? `${to.meta.title} — Мечта изобилия` : publicTitle;
            if (robots) {
                robots.content =
                    to.name === 'home'
                        ? 'index, follow, max-image-preview:large'
                        : 'noindex, nofollow, noarchive';
            }
        });

        router.beforeEach(async (to) => {
            if (!to.meta.requiresAuth && !to.meta.guestOnly) {
                return true;
            }

            const authStore = useAuthStore();

            await authStore.restoreSession();

            if (to.meta.requiresAuth && !authStore.isAuthenticated) {
                return { name: 'admin-login' };
            }

            if (to.meta.guestOnly && authStore.isAuthenticated) {
                return { name: 'admin-dashboard' };
            }

            return true;
        });
    }

    return router;
}
