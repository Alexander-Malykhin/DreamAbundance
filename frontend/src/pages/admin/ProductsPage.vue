<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';

import { useProductsStore } from '@/stores/products.js';
import { useCategoriesStore } from '@/stores/categories.js';

import ProductsHeading from '@components/admin/products/ProductsHeading.vue';
import ProductsTabs from '@components/admin/products/ProductsTabs.vue';
import ProductsFilters from '@components/admin/products/ProductsFilters.vue';
import ProductsMobileFilters from '@components/admin/products/ProductsMobileFilters.vue';
import ProductsList from '@components/admin/products/ProductsList.vue';
import ProductsPagination from '@components/admin/products/ProductsPagination.vue';
import AdminListSkeleton from '@components/admin/AdminListSkeleton.vue';

const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const router = useRouter();

const isFiltersOpen = ref(false);

const { products, stats, statsError, pagination, isLoading, isEmpty, hasFilters, error } =
    storeToRefs(productsStore);

onMounted(async () => {
    await Promise.all([productsStore.refreshProducts(), categoriesStore.loadCategories()]);
});

const handleEditProduct = (id) => {
    router.push({
        name: 'admin-product-edit',
        params: { id },
    });
};
</script>

<template>
    <div class="flex min-w-0 flex-col gap-6">
        <ProductsHeading :total="stats?.all ?? 0" />

        <div class="hidden md:block">
            <ProductsTabs />
        </div>

        <p v-if="statsError" role="alert" class="text-xs text-red-400">
            {{ statsError }}
        </p>

        <ProductsFilters />

        <div class="flex items-center justify-between gap-3 md:hidden">
            <ProductsTabs />

            <button
                type="button"
                class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-xs font-medium text-white transition-colors hover:border-pink"
                @click="isFiltersOpen = true"
            >
                Фильтры

                <span v-if="hasFilters" class="size-2 rounded-full bg-pink" />
            </button>
        </div>

        <section
            v-if="isLoading && isEmpty"
            class="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-6"
            role="status"
            aria-label="Загрузка товаров"
        >
            <span class="sr-only">Загрузка товаров…</span>
            <AdminListSkeleton :count="pagination.limit" />
        </section>

        <p v-else-if="isLoading" role="status" class="sr-only">Обновление товаров…</p>

        <section
            v-if="error"
            role="alert"
            class="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6"
        >
            <p class="text-sm text-red-400">
                {{ error }}
            </p>

            <button
                type="button"
                class="w-fit cursor-pointer text-sm text-pink underline"
                @click="productsStore.loadProducts()"
            >
                Повторить запрос
            </button>
        </section>

        <section
            v-if="isEmpty && !isLoading && !error"
            class="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-6 py-12 text-center"
        >
            <h3 class="font-medium text-white">
                {{ hasFilters ? 'Товары не найдены' : 'Пока нет товаров' }}
            </h3>

            <p class="text-sm text-text-muted">
                {{
                    hasFilters
                        ? 'Попробуйте изменить параметры поиска.'
                        : 'Добавьте первый товар в ваш каталог.'
                }}
            </p>

            <button
                v-if="hasFilters"
                type="button"
                class="cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-pink transition-colors hover:border-pink"
                @click="productsStore.resetFilters()"
            >
                Сбросить фильтры
            </button>
        </section>

        <ProductsList
            v-if="!isEmpty"
            :products="products"
            :aria-busy="isLoading"
            @edit-product="handleEditProduct"
        >
            <template #pagination>
                <ProductsPagination
                    :pagination="pagination"
                    :is-loading="isLoading"
                    @change-page="productsStore.setPage"
                />
            </template>
        </ProductsList>

        <ProductsMobileFilters v-if="isFiltersOpen" @close="isFiltersOpen = false" />
    </div>
</template>
