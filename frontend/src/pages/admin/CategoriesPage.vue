<script setup>
import { onMounted, ref, computed } from 'vue';
import { storeToRefs } from 'pinia';

import { useCategoriesStore } from '@/stores/categories.js';
import { useToastStore } from '@/stores/toast.js';

import { useUnsavedChanges } from '@/composables/useUnsavedChanges.js';

import BaseText from '@ui/BaseText.vue';

import CategoriesList from '@components/admin/categories/CategoriesList.vue';
import CategoryForm from '@components/admin/categories/CategoryForm.vue';
import CategoryEditModal from '@components/admin/categories/CategoryEditModal.vue';
import CategoryDeleteModal from '@components/admin/categories/CategoryDeleteModal.vue';

const categoriesStore = useCategoriesStore();
const toastStore = useToastStore();

const { total, isBusy, isCreating, isUpdating, isDeleting, error } = storeToRefs(categoriesStore);

const selectedCategory = ref(null);
const categoryToDelete = ref(null);

const isMutationPending = computed(() => {
    return isCreating.value || isUpdating.value || isDeleting.value;
});

useUnsavedChanges({
    hasChanges: false,
    isBusy: isMutationPending,

    onBlocked: () => {
        toastStore.warning('Дождитесь завершения текущей операции');
    },
});

const handleEdit = (category) => {
    if (isBusy.value || selectedCategory.value || categoryToDelete.value) {
        return;
    }

    selectedCategory.value = category;
};

const handleCloseEdit = () => {
    selectedCategory.value = null;
};

const handleDelete = (category) => {
    if (isBusy.value || selectedCategory.value || categoryToDelete.value) {
        return;
    }

    categoryToDelete.value = category;
};

const handleCloseDelete = () => {
    categoryToDelete.value = null;
};

const loadCategories = async () => {
    if (isBusy.value) return;

    const result = await categoriesStore.loadCategories();

    if (result === null && error.value) {
        toastStore.error(error.value);
    }
};

onMounted(loadCategories);
</script>

<template>
    <div class="flex min-w-0 flex-col gap-6">
        <div class="flex flex-col gap-2">
            <h1 class="text-2xl font-bold tracking-tight text-white md:text-3xl">Категории</h1>

            <BaseText size="small">
                <span class="xl:hidden"> Разделов меню: {{ total }} </span>

                <span class="hidden xl:inline"> Соберите меню по разделам. </span>
            </BaseText>
        </div>

        <div class="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-3">
            <CategoriesList
                class="xl:col-span-2"
                @edit-category="handleEdit"
                @delete-category="handleDelete"
            />

            <div class="flex min-w-0 flex-col gap-4">
                <CategoryForm />

                <div class="rounded-xl border border-pink/10 bg-pink/10 p-4">
                    <div class="flex flex-col gap-2">
                        <span class="text-sm font-medium text-pink"> Удобный порядок в меню </span>

                        <p class="text-xs leading-relaxed text-text-muted">
                            Категорию с товарами можно удалить после их переноса в другой раздел.
                        </p>
                    </div>
                </div>
            </div>
        </div>

        <CategoryEditModal
            v-if="selectedCategory"
            :key="selectedCategory.id"
            :category="selectedCategory"
            @close="handleCloseEdit"
        />

        <CategoryDeleteModal
            v-if="categoryToDelete"
            :key="categoryToDelete.id"
            :category="categoryToDelete"
            @close="handleCloseDelete"
        />
    </div>
</template>
