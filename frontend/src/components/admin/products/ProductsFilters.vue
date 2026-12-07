<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import { storeToRefs } from 'pinia';
import { useProductsStore } from '@/stores/products.js';
import { useCategoriesStore } from '@/stores/categories.js';
import BaseSelect from '@ui/BaseSelect.vue';

const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();

const { filters } = storeToRefs(productsStore);
const { categories } = storeToRefs(categoriesStore);

const search = ref(filters.value.search);

const categoryOptions = computed(() => [
    {
        label: 'Все категории',
        value: null,
    },

    ...categories.value.map((category) => ({
        label: category.name,
        value: category.id,
    })),
]);

const visibilityOptions = [
    {
        label: 'Все товары',
        value: null,
    },
    {
        label: 'На сайте',
        value: true,
    },
    {
        label: 'Скрытые',
        value: false,
    },
];

const sortOptions = [
    {
        label: 'Сначала новые',
        value: 'createdAt:desc',
    },
    {
        label: 'Сначала старые',
        value: 'createdAt:asc',
    },
    {
        label: 'Недавно изменённые',
        value: 'updatedAt:desc',
    },
    {
        label: 'Сначала дешевле',
        value: 'price:asc',
    },
    {
        label: 'Сначала дороже',
        value: 'price:desc',
    },
    {
        label: 'По названию А–Я',
        value: 'name:asc',
    },
    {
        label: 'По названию Я–А',
        value: 'name:desc',
    },
];

const selectedSort = computed(() => {
    return `${filters.value.sortBy}:${filters.value.sortOrder}`;
});

let searchTimer;

watch(search, (value) => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        if (value.trim() !== filters.value.search) {
            productsStore.setFilters({
                search: value.trim(),
            });
        }
    }, 350);
});

watch(
    () => filters.value.search,
    (value) => {
        search.value = value;
    },
);

onBeforeUnmount(() => {
    clearTimeout(searchTimer);
});

const handleSort = (value) => {
    const [sortBy, sortOrder] = value.split(':');

    productsStore.setFilters({
        sortBy,
        sortOrder,
    });
};
</script>

<template>
    <div class="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div class="flex min-w-0 flex-col gap-2 md:col-span-2">
            <label for="product-search" class="text-xs font-medium text-white"> Поиск </label>

            <div class="relative">
                <input
                    id="product-search"
                    v-model="search"
                    type="search"
                    maxlength="255"
                    placeholder="Название или описание"
                    class="w-full rounded-lg border border-border bg-surface py-3 pr-12 pl-4 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink"
                />

                <BaseIcon
                    name="search"
                    class="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-text-muted"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    aria-hidden="true"
                />
            </div>
        </div>

        <BaseSelect
            label="Категория"
            :model-value="filters.categoryId"
            :options="categoryOptions"
            class="hidden md:flex"
            @update:model-value="productsStore.setFilters({ categoryId: $event })"
        />

        <BaseSelect
            label="Видимость"
            :model-value="filters.isActive"
            :options="visibilityOptions"
            class="hidden xl:flex"
            @update:model-value="productsStore.setFilters({ isActive: $event })"
        />

        <BaseSelect
            label="Сортировка"
            :model-value="selectedSort"
            :options="sortOptions"
            class="hidden md:flex"
            @update:model-value="handleSort"
        />
    </div>
</template>
