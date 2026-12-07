<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { RouterLink } from 'vue-router';
import AdminListSkeleton from '@components/admin/AdminListSkeleton.vue';

defineProps({
    products: {
        type: Array,
        default: () => [],
    },
    isLoading: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['edit-product']);

const priceFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('ru-RU');

const formatPrice = (price) => {
    return priceFormatter.format(Number(price));
};

const formatDate = (date) => {
    return date ? dateFormatter.format(new Date(date)) : '—';
};

const getProductImage = (product) => {
    return product.images?.find((image) => image.isMain)?.path || product.images?.[0]?.path || null;
};
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-4 md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:border-border md:bg-surface"
        :aria-busy="isLoading"
    >
        <div class="flex items-center justify-between gap-4 md:p-5">
            <h2 class="text-lg font-semibold text-white">Последние изменения</h2>

            <RouterLink
                :to="{ name: 'admin-products' }"
                class="hidden rounded-lg bg-background px-5 py-3 text-xs text-muted transition-colors hover:text-pink md:block"
            >
                Все товары
            </RouterLink>
        </div>

        <!-- Загрузка -->
        <div
            v-if="isLoading && !products.length"
            class="flex flex-col gap-3 p-4"
            role="status"
            aria-label="Загрузка товаров"
        >
            <span class="sr-only">Загрузка товаров…</span>
            <AdminListSkeleton />
        </div>

        <!-- Пустой каталог -->
        <div
            v-else-if="!products.length"
            class="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface px-6 py-12 text-center md:rounded-none md:border-0"
        >
            <div class="flex size-14 items-center justify-center rounded-full bg-pink/10 text-pink">
                <BaseIcon
                    name="cup-saucer"
                    class="size-7"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />
            </div>

            <h3 class="font-semibold text-white">Пока нет товаров</h3>

            <p class="max-w-xs text-sm text-muted">
                Здесь будут отображаться последние добавленные и изменённые товары вашего каталога.
            </p>

            <RouterLink
                :to="{ name: 'admin-products' }"
                class="mt-2 text-sm font-medium text-pink transition-colors hover:text-mint"
            >
                Перейти к товарам ↗
            </RouterLink>
        </div>

        <template v-else>
            <p v-if="isLoading" role="status" class="sr-only">Обновление товаров…</p>
            <!-- Таблица: планшет и компьютер -->
            <div class="hidden overflow-x-auto md:block">
                <table class="w-full text-left text-sm">
                    <thead class="bg-white/5 text-xs font-normal text-muted">
                        <tr>
                            <th class="p-5 font-normal">Товар</th>

                            <th class="hidden p-4 font-normal xl:table-cell">Категория</th>

                            <th class="p-4 font-normal">Цена</th>

                            <th class="p-4 font-normal">Видимость</th>

                            <th class="hidden p-4 font-normal xl:table-cell">Обновлено</th>

                            <th class="p-4">
                                <span class="sr-only">Действия</span>
                            </th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-border">
                        <tr
                            v-for="product in products"
                            :key="product.id"
                            class="transition-colors hover:bg-white/5"
                        >
                            <td class="p-4">
                                <div class="flex items-center gap-4">
                                    <img
                                        v-if="getProductImage(product)"
                                        :src="getProductImage(product)"
                                        :alt="product.name"
                                        class="size-12 shrink-0 rounded-lg object-contain"
                                        loading="lazy"
                                    />

                                    <div v-else class="size-12 shrink-0 rounded-lg bg-background" />

                                    <div class="flex min-w-0 flex-col gap-1">
                                        <span class="font-medium text-white">
                                            {{ product.name }}
                                        </span>

                                        <span class="text-xs text-muted">
                                            <span class="xl:hidden">
                                                {{ product.category?.name }} ·
                                            </span>

                                            ID {{ product.id }}
                                        </span>
                                    </div>
                                </div>
                            </td>

                            <td class="hidden p-4 text-muted xl:table-cell">
                                {{ product.category?.name || '—' }}
                            </td>

                            <td class="p-4 font-medium whitespace-nowrap text-white">
                                {{ formatPrice(product.price) }}
                            </td>

                            <td class="p-4">
                                <span
                                    class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs whitespace-nowrap"
                                    :class="
                                        product.isActive
                                            ? 'bg-mint/10 text-mint'
                                            : 'bg-yellow-300/10 text-yellow-300'
                                    "
                                >
                                    <span class="size-1.5 rounded-full bg-current" />

                                    {{ product.isActive ? 'На сайте' : 'Скрыт' }}
                                </span>
                            </td>

                            <td class="hidden p-4 text-xs text-muted xl:table-cell">
                                {{ formatDate(product.updatedAt) }}
                            </td>

                            <td class="p-4">
                                <button
                                    type="button"
                                    :aria-label="`Редактировать ${product.name}`"
                                    class="cursor-pointer rounded-lg p-2 text-muted transition-colors hover:bg-pink/10 hover:text-pink"
                                    @click="emit('edit-product', product.id)"
                                >
                                    <BaseIcon
                                        name="edit"
                                        class="size-5"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="1.5"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        aria-hidden="true"
                                    />
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Карточки: мобильная версия -->
            <div class="flex flex-col gap-3 md:hidden">
                <article
                    v-for="(product, index) in products"
                    :key="product.id"
                    class="rounded-xl border border-border bg-surface p-4"
                    :class="{ hidden: index > 1 }"
                >
                    <button
                        type="button"
                        class="flex w-full cursor-pointer items-center gap-3 text-left"
                        @click="emit('edit-product', product.id)"
                    >
                        <img
                            v-if="getProductImage(product)"
                            :src="getProductImage(product)"
                            :alt="product.name"
                            class="size-16 shrink-0 rounded-lg object-contain"
                            loading="lazy"
                        />

                        <div v-else class="size-16 shrink-0 rounded-lg bg-background" />

                        <div class="flex min-w-0 flex-1 flex-col gap-2">
                            <h3 class="text-sm font-medium text-white">
                                {{ product.name }}
                            </h3>

                            <span class="text-xs text-muted">
                                {{ product.category?.name || '—' }}
                            </span>

                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <span class="text-sm font-semibold text-pink">
                                    {{ formatPrice(product.price) }}
                                </span>

                                <span
                                    class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs whitespace-nowrap"
                                    :class="
                                        product.isActive
                                            ? 'bg-mint/10 text-mint'
                                            : 'bg-yellow-300/10 text-yellow-300'
                                    "
                                >
                                    <span class="size-1 rounded-full bg-current" />

                                    {{ product.isActive ? 'На сайте' : 'Скрыт' }}
                                </span>
                            </div>
                        </div>
                    </button>
                </article>

                <RouterLink
                    :to="{ name: 'admin-products' }"
                    class="flex justify-center rounded-lg border border-border bg-surface px-4 py-3 text-sm text-white transition-colors hover:border-pink hover:text-pink"
                >
                    Все товары
                </RouterLink>
            </div>
        </template>
    </section>
</template>
