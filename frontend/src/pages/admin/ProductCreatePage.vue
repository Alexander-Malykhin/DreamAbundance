<script setup>
import { ref, computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink, useRouter } from 'vue-router';

import { useProductsStore } from '@/stores/products.js';
import { useCategoriesStore } from '@/stores/categories.js';
import { useToastStore } from '@/stores/toast.js';

import { isValidProduct, prepareProductPayload } from '@/utils/productForm.js';
import { useUnsavedChanges } from '@/composables/useUnsavedChanges.js';

import ProductForm from '@components/admin/products/ProductForm.vue';
import ProductImages from '@components/admin/products/ProductImages.vue';
import ProductPreview from '@components/admin/products/ProductPreview.vue';
import ProductVisibility from '@components/admin/products/ProductVisibility.vue';
import UnsavedChangesModal from '@/ui/UnsavedChangesModal.vue';

const router = useRouter();

const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const toastStore = useToastStore();

const { isCreating, createError } = storeToRefs(productsStore);

const {
    categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
} = storeToRefs(categoriesStore);

const createEmptyProduct = () => ({
    name: '',
    categoryId: null,
    price: '',
    description: '',
    ingredients: [],
    isActive: true,
    images: [],
});

const product = ref(createEmptyProduct());
const originalProduct = ref(createEmptyProduct());

const createdProductId = ref(null);

const isValid = computed(() => {
    return isValidProduct(product.value);
});

const hasChanges = computed(() => {
    if (createdProductId.value !== null) return false;

    return JSON.stringify(product.value) !== JSON.stringify(originalProduct.value);
});

const canCreate = computed(() => {
    return (
        isValid.value &&
        !isCreating.value &&
        !isCategoriesLoading.value &&
        !categoriesError.value &&
        createdProductId.value === null
    );
});

const {
    isModalOpen: isUnsavedModalOpen,
    confirmLeave,
    cancelLeave,
} = useUnsavedChanges({
    hasChanges,
    isBusy: isCreating,

    onBlocked: () => {
        toastStore.warning('Дождитесь завершения создания товара');
    },
});

const openCreatedProduct = async () => {
    if (createdProductId.value === null) return;

    await router.replace({
        name: 'admin-product-edit',
        params: {
            id: createdProductId.value,
        },
    });
};

const handleSubmit = async () => {
    if (!canCreate.value) return;

    const createdProduct = await productsStore.createProduct(prepareProductPayload(product.value));

    if (!createdProduct) {
        toastStore.error(createError.value || 'Не удалось создать товар');

        return;
    }

    createdProductId.value = createdProduct.id;

    toastStore.success(`Товар «${createdProduct.name}» успешно создан`);

    await openCreatedProduct();
};

onMounted(() => {
    createError.value = null;

    categoriesStore.loadCategories();
});
</script>

<template>
    <div class="flex min-w-0 flex-col gap-6">
        <form
            class="flex min-w-0 flex-col gap-6"
            :aria-busy="isCreating"
            @submit.prevent="handleSubmit"
        >
            <div class="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <div class="flex min-w-0 flex-col gap-2">
                    <h1 class="text-2xl font-bold tracking-tight text-white md:text-3xl">
                        Новый товар
                    </h1>

                    <div class="flex flex-wrap items-center gap-3">
                        <p class="text-sm text-text-muted">Добавьте новый вкус в меню.</p>

                        <span
                            v-if="hasChanges"
                            class="inline-flex items-center gap-2 rounded-full bg-yellow/10 px-3 py-1 text-xs text-yellow"
                        >
                            <span class="size-1.5 shrink-0 rounded-full bg-current" />

                            Есть несохранённые изменения
                        </span>
                    </div>
                </div>

                <div class="hidden shrink-0 items-center justify-end gap-3 md:flex">
                    <RouterLink
                        :to="{ name: 'admin-products' }"
                        class="rounded-lg border border-border bg-surface px-5 py-3 text-sm text-white transition-colors hover:border-pink"
                    >
                        Отмена
                    </RouterLink>

                    <button
                        type="submit"
                        :disabled="!canCreate"
                        class="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <span
                            v-if="isCreating"
                            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />

                        {{ isCreating ? 'Создаём товар...' : 'Создать товар' }}
                    </button>
                </div>
            </div>

            <p
                v-if="createError || categoriesError"
                role="alert"
                class="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
            >
                {{ createError || categoriesError }}
            </p>

            <div
                v-if="createdProductId !== null"
                role="status"
                class="flex flex-col items-start gap-3 rounded-xl border border-mint/20 bg-mint/10 p-4"
            >
                <p class="text-sm text-mint">
                    Товар успешно создан. Теперь можно добавить фотографии.
                </p>

                <button
                    type="button"
                    class="cursor-pointer rounded-lg bg-mint px-4 py-3 text-sm font-medium text-on-accent transition-opacity hover:opacity-85"
                    @click="openCreatedProduct"
                >
                    Перейти к редактированию
                </button>
            </div>

            <div class="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3">
                <div class="flex min-w-0 flex-col gap-5 xl:col-span-2">
                    <ProductForm
                        v-model="product"
                        :categories="categories"
                        :disabled="isCreating || isCategoriesLoading || createdProductId !== null"
                    />

                    <ProductImages />
                </div>

                <div class="flex min-w-0 flex-col gap-5">
                    <ProductPreview :product="product" class="hidden xl:flex" />

                    <ProductVisibility
                        v-model="product.isActive"
                        :disabled="isCreating || createdProductId !== null"
                    />
                </div>
            </div>

            <div class="flex flex-col gap-3 md:hidden">
                <button
                    type="submit"
                    :disabled="!canCreate"
                    class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span
                        v-if="isCreating"
                        class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    {{ isCreating ? 'Создаём товар...' : 'Создать товар' }}
                </button>

                <RouterLink
                    :to="{ name: 'admin-products' }"
                    class="flex w-full justify-center rounded-lg border border-border bg-surface px-5 py-3 text-sm text-white transition-colors hover:border-pink"
                >
                    Отмена
                </RouterLink>
            </div>
        </form>

        <UnsavedChangesModal
            v-if="isUnsavedModalOpen"
            @confirm="confirmLeave"
            @cancel="cancelLeave"
        />
    </div>
</template>
