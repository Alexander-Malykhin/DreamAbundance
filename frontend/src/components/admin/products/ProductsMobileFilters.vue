<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { storeToRefs } from 'pinia';

import { useProductsStore } from '@/stores/products.js';
import { useCategoriesStore } from '@/stores/categories.js';

import BaseSelect from '@ui/BaseSelect.vue';

const emit = defineEmits(['close']);

const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();

const { filters } = storeToRefs(productsStore);
const { categories } = storeToRefs(categoriesStore);

const dialog = ref(null);
const isVisible = ref(false);
const isClosing = ref(false);

let closeTimer;
let animationFrame;
let secondAnimationFrame;

const categoryId = ref(filters.value.categoryId);
const isActive = ref(filters.value.isActive);
const sort = ref(`${filters.value.sortBy}:${filters.value.sortOrder}`);

const categoryOptions = computed(() => [
    { label: 'Все категории', value: null },

    ...categories.value.map((category) => ({
        label: category.name,
        value: category.id,
    })),
]);

const visibilityOptions = [
    { label: 'Все товары', value: null },
    { label: 'На сайте', value: true },
    { label: 'Скрытые', value: false },
];

const sortOptions = [
    { label: 'Сначала новые', value: 'createdAt:desc' },
    { label: 'Сначала старые', value: 'createdAt:asc' },
    { label: 'Недавно изменённые', value: 'updatedAt:desc' },
    { label: 'Сначала дешевле', value: 'price:asc' },
    { label: 'Сначала дороже', value: 'price:desc' },
    { label: 'По названию А–Я', value: 'name:asc' },
    { label: 'По названию Я–А', value: 'name:desc' },
];

onMounted(() => {
    dialog.value.showModal();

    animationFrame = requestAnimationFrame(() => {
        secondAnimationFrame = requestAnimationFrame(() => {
            if (!isClosing.value) {
                isVisible.value = true;
            }
        });
    });
});

const finishClose = () => {
    clearTimeout(closeTimer);

    if (dialog.value?.open) {
        dialog.value.close();

        emit('close');
    }
};

const handleClose = () => {
    if (isClosing.value) return;

    isClosing.value = true;
    isVisible.value = false;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finishClose();
        return;
    }

    closeTimer = setTimeout(finishClose, 350);
};

const handleTransitionEnd = (event) => {
    if (isClosing.value && event.target === dialog.value && event.propertyName === 'opacity') {
        finishClose();
    }
};

const handleApply = () => {
    if (isClosing.value) return;

    const [sortBy, sortOrder] = sort.value.split(':');

    productsStore.setFilters({
        categoryId: categoryId.value,
        isActive: isActive.value,
        sortBy,
        sortOrder,
    });

    handleClose();
};

const handleReset = () => {
    categoryId.value = null;
    isActive.value = null;
    sort.value = 'createdAt:desc';
};

onBeforeUnmount(() => {
    clearTimeout(closeTimer);
    cancelAnimationFrame(animationFrame);
    cancelAnimationFrame(secondAnimationFrame);
});
</script>

<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-labelledby="mobile-filters-title"
            class="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-background text-white transition-[translate,opacity] duration-300 ease-in-out backdrop:bg-background motion-reduce:transition-none"
            :class="isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'"
            :inert="isClosing"
            @cancel.prevent="handleClose"
            @transitionend="handleTransitionEnd"
        >
            <div class="flex h-full flex-col gap-8 overflow-y-auto p-5">
                <header class="flex shrink-0 items-center justify-between gap-4">
                    <h2 id="mobile-filters-title" class="text-2xl font-bold tracking-tight">
                        Фильтры
                    </h2>

                    <button
                        type="button"
                        aria-label="Закрыть фильтры"
                        class="cursor-pointer rounded-lg p-2 text-text-muted transition-colors hover:text-pink"
                        @click="handleClose"
                    >
                        <BaseIcon
                            name="close"
                            class="size-6"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            aria-hidden="true"
                        />
                    </button>
                </header>

                <div class="flex flex-col gap-6">
                    <BaseSelect v-model="categoryId" label="Категория" :options="categoryOptions" />

                    <BaseSelect v-model="isActive" label="Видимость" :options="visibilityOptions" />

                    <BaseSelect v-model="sort" label="Сортировка" :options="sortOptions" />
                </div>

                <div class="mt-auto flex shrink-0 flex-col gap-4 pt-8">
                    <button
                        type="button"
                        class="w-full cursor-pointer rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85"
                        @click="handleApply"
                    >
                        Применить фильтры
                    </button>

                    <button
                        type="button"
                        class="w-full cursor-pointer rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium text-white transition-colors hover:border-pink hover:text-pink"
                        @click="handleReset"
                    >
                        Сбросить
                    </button>
                </div>
            </div>
        </dialog>
    </Teleport>
</template>
