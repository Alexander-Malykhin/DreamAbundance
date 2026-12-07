import { defineStore, acceptHMRUpdate } from 'pinia';
import { ref, computed } from 'vue';

import {
    getCategories,
    createCategory as createCategoryRequest,
    updateCategory as updateCategoryRequest,
    deleteCategory as deleteCategoryRequest,
} from '@/api/categories.js';

export const useCategoriesStore = defineStore('categories', () => {
    const categories = ref([]);
    const search = ref('');

    const isLoading = ref(false);
    const isCreating = ref(false);
    const isUpdating = ref(false);
    const isDeleting = ref(false);

    const error = ref(null);
    const formError = ref(null);
    const updateError = ref(null);
    const deleteError = ref(null);

    const createErrorStatus = ref(null);
    const updateErrorStatus = ref(null);
    const deleteErrorStatus = ref(null);

    let loadPromise = null;

    const total = computed(() => categories.value.length);

    const isBusy = computed(() => {
        return isLoading.value || isCreating.value || isUpdating.value || isDeleting.value;
    });

    const filteredCategories = computed(() => {
        const query = search.value.trim().toLowerCase();

        return categories.value.filter((category) => category.name.toLowerCase().includes(query));
    });

    const validateName = (name) => {
        if (typeof name !== 'string' || !name.trim()) {
            return 'Введите название категории';
        }

        if (name.trim().length > 255) {
            return 'Название не должно превышать 255 символов';
        }

        return null;
    };

    const isValidId = (id) => {
        return Number.isInteger(id) && id > 0 && id <= 2147483647;
    };

    async function loadCategories() {
        if (loadPromise) return loadPromise;
        if (isBusy.value) return null;

        isLoading.value = true;
        error.value = null;

        loadPromise = (async () => {
            try {
                categories.value = await getCategories();
                return categories.value;
            } catch (err) {
                error.value = err.response?.data?.message || 'Не удалось загрузить категории';
                return null;
            } finally {
                isLoading.value = false;
            }
        })();

        try {
            return await loadPromise;
        } finally {
            loadPromise = null;
        }
    }

    async function createCategory(name) {
        if (isBusy.value) return false;

        formError.value = validateName(name);
        createErrorStatus.value = null;

        if (formError.value) return false;

        isCreating.value = true;

        try {
            const category = await createCategoryRequest({
                name: name.trim(),
            });

            categories.value.push(category);

            return true;
        } catch (err) {
            createErrorStatus.value = err.response?.status ?? null;

            formError.value =
                createErrorStatus.value === 409
                    ? 'Категория с таким названием уже существует'
                    : err.response?.data?.message || 'Не удалось создать категорию';

            return false;
        } finally {
            isCreating.value = false;
        }
    }

    async function updateCategory(id, name) {
        if (isBusy.value) return false;

        updateError.value = validateName(name);
        updateErrorStatus.value = null;

        if (!isValidId(id)) {
            updateError.value = 'Некорректный ID категории';

            return false;
        }

        if (updateError.value) return false;

        isUpdating.value = true;

        try {
            const updatedCategory = await updateCategoryRequest(id, {
                name: name.trim(),
            });

            const index = categories.value.findIndex((category) => category.id === id);

            if (index !== -1) {
                categories.value[index] = updatedCategory;
            }

            return true;
        } catch (err) {
            updateErrorStatus.value = err.response?.status ?? null;

            updateError.value =
                updateErrorStatus.value === 409
                    ? 'Категория с таким названием уже существует'
                    : err.response?.data?.message || 'Не удалось обновить категорию';

            return false;
        } finally {
            isUpdating.value = false;
        }
    }

    async function deleteCategory(id) {
        if (isBusy.value) return false;

        deleteError.value = null;
        deleteErrorStatus.value = null;

        if (!isValidId(id)) {
            deleteError.value = 'Некорректный ID категории';

            return false;
        }

        isDeleting.value = true;

        try {
            await deleteCategoryRequest(id);

            categories.value = categories.value.filter((category) => category.id !== id);

            return true;
        } catch (err) {
            deleteErrorStatus.value = err.response?.status ?? null;

            deleteError.value =
                deleteErrorStatus.value === 409
                    ? 'Нельзя удалить категорию, содержащую товары. Сначала перенесите товары в другой раздел.'
                    : err.response?.data?.message || 'Не удалось удалить категорию';

            return false;
        } finally {
            isDeleting.value = false;
        }
    }

    return {
        categories,
        search,
        total,
        filteredCategories,

        isLoading,
        isCreating,
        isUpdating,
        isDeleting,
        isBusy,

        error,
        formError,
        updateError,
        deleteError,

        createErrorStatus,
        updateErrorStatus,
        deleteErrorStatus,

        loadCategories,
        createCategory,
        updateCategory,
        deleteCategory,
    };
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useCategoriesStore, import.meta.hot));
}
