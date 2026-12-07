<script setup>
import { ref, computed, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { useProductsStore } from '@/stores/products.js';
import { useCategoriesStore } from '@/stores/categories.js';
import { useToastStore } from '@/stores/toast.js';

import { isValidProduct, prepareProductPayload } from '@/utils/productForm.js';
import { useUnsavedChanges } from '@/composables/useUnsavedChanges.js';

import ProductForm from '@components/admin/products/ProductForm.vue';
import ProductImages from '@components/admin/products/ProductImages.vue';
import ProductPreview from '@components/admin/products/ProductPreview.vue';
import ProductVisibility from '@components/admin/products/ProductVisibility.vue';
import ProductDeleteModal from '@components/admin/products/ProductDeleteModal.vue';
import UnsavedChangesModal from '@/ui/UnsavedChangesModal.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';
import AdminFormSkeleton from '@components/admin/AdminFormSkeleton.vue';

const route = useRoute();
const router = useRouter();

const productsStore = useProductsStore();
const categoriesStore = useCategoriesStore();
const toastStore = useToastStore();

const { isProductLoading, isUpdating, isDeleting, productError, updateError } =
    storeToRefs(productsStore);

const {
    categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
} = storeToRefs(categoriesStore);

const productId = computed(() => Number(route.params.id));

const product = ref(null);
const originalProduct = ref(null);

const isDeleteModalOpen = ref(false);
const isImagesBusy = ref(false);

let requestId = 0;

const isBusy = computed(() => {
    return isUpdating.value || isDeleting.value || isImagesBusy.value;
});

const isValid = computed(() => {
    return isValidProduct(product.value);
});

const hasChanges = computed(() => {
    if (!product.value || !originalProduct.value) {
        return false;
    }

    return (
        JSON.stringify(prepareProductPayload(product.value)) !==
        JSON.stringify(prepareProductPayload(originalProduct.value))
    );
});

const canSave = computed(() => {
    return (
        isValid.value &&
        hasChanges.value &&
        !isBusy.value &&
        !isProductLoading.value &&
        !isCategoriesLoading.value &&
        !categoriesError.value
    );
});

const {
    isModalOpen: isUnsavedModalOpen,
    confirmLeave,
    cancelLeave,
} = useUnsavedChanges({
    hasChanges,
    isBusy,

    onBlocked: () => {
        toastStore.warning('Дождитесь завершения текущей операции');
    },
});

const setProduct = (data) => {
    product.value = {
        ...data,
        description: data.description ?? '',
        ingredients: [...(data.ingredients ?? [])],
        images: [...(data.images ?? [])],
    };

    originalProduct.value = JSON.parse(JSON.stringify(product.value));
};

const loadPage = async () => {
    const currentRequestId = ++requestId;

    updateError.value = null;
    productError.value = null;

    product.value = null;
    originalProduct.value = null;

    isImagesBusy.value = false;
    isDeleteModalOpen.value = false;

    if (
        !Number.isInteger(productId.value) ||
        productId.value <= 0 ||
        productId.value > 2147483647
    ) {
        productError.value = 'Некорректный ID товара';

        return;
    }

    const [data] = await Promise.all([
        productsStore.loadProduct(productId.value),
        categoriesStore.loadCategories(),
    ]);

    if (currentRequestId !== requestId) return;

    if (data) {
        setProduct(data);
    }
};

const handleSubmit = async () => {
    if (!canSave.value) return;

    const id = productId.value;

    const updatedProduct = await productsStore.updateProduct(
        id,
        prepareProductPayload(product.value),
    );

    if (productId.value !== id) return;

    if (updatedProduct) {
        setProduct(updatedProduct);

        toastStore.success('Изменения успешно сохранены');
    } else {
        toastStore.error(updateError.value || 'Не удалось сохранить изменения');
    }
};

const handleOpenDelete = () => {
    if (!product.value || isBusy.value) return;

    isDeleteModalOpen.value = true;
};

const handleDeleted = async () => {
    const name = product.value?.name;

    isDeleteModalOpen.value = false;

    product.value = null;
    originalProduct.value = null;

    toastStore.success(name ? `Товар «${name}» удалён` : 'Товар успешно удалён');

    await router.replace({
        name: 'admin-products',
    });
};

watch(productId, loadPage, { immediate: true });
</script>

<template>
    <div class="flex min-w-0 flex-col gap-6">
        <div
            v-if="(isProductLoading || isCategoriesLoading) && !product"
            class="flex flex-col gap-5"
            role="status"
            aria-label="Загрузка товара"
        >
            <span class="sr-only">Загрузка товара…</span>
            <BaseSkeleton class="h-10 w-64 max-w-full" />

            <div class="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <AdminFormSkeleton class="xl:col-span-2" />

                <div
                    aria-hidden="true"
                    class="hidden flex-col gap-5 rounded-2xl border border-border bg-surface p-6 xl:flex"
                >
                    <BaseSkeleton class="aspect-square w-full rounded-xl" />
                    <BaseSkeleton class="h-5 w-3/4" />
                    <BaseSkeleton class="h-4 w-1/2" />
                    <BaseSkeleton class="h-10 w-full" />
                </div>
            </div>
        </div>

        <div
            v-else-if="productError"
            role="alert"
            class="flex flex-col items-start gap-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-6"
        >
            <h1 class="text-xl font-semibold text-white">Не удалось открыть товар</h1>

            <p class="text-sm text-red-400">
                {{ productError }}
            </p>

            <div class="flex flex-wrap gap-3">
                <button
                    type="button"
                    class="cursor-pointer rounded-lg bg-pink px-4 py-3 text-sm font-medium text-on-accent"
                    @click="loadPage"
                >
                    Повторить запрос
                </button>

                <RouterLink
                    :to="{ name: 'admin-products' }"
                    class="rounded-lg border border-border px-4 py-3 text-sm text-white transition-colors hover:border-pink"
                >
                    К списку товаров
                </RouterLink>
            </div>
        </div>

        <form
            v-else-if="product"
            class="flex min-w-0 flex-col gap-6"
            :aria-busy="isBusy"
            @submit.prevent="handleSubmit"
        >
            <div class="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <div class="flex min-w-0 flex-col gap-2">
                    <h1
                        class="wrap-break-word text-2xl font-bold tracking-tight text-white md:text-3xl"
                    >
                        {{ originalProduct?.name }}
                    </h1>

                    <div class="flex flex-wrap items-center gap-3">
                        <p class="text-sm text-text-muted">
                            Редактирование товара · ID {{ product.id }}
                        </p>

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
                        :disabled="!canSave"
                        class="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <span
                            v-if="isUpdating"
                            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />

                        {{ isUpdating ? 'Сохранение...' : 'Сохранить изменения' }}
                    </button>
                </div>
            </div>

            <p
                v-if="categoriesError"
                role="alert"
                class="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
            >
                {{ categoriesError }}
            </p>

            <div class="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3">
                <div class="flex min-w-0 flex-col gap-5 xl:col-span-2">
                    <ProductForm
                        v-model="product"
                        :categories="categories"
                        :disabled="isBusy || isCategoriesLoading"
                    />

                    <ProductImages
                        :key="product.id"
                        v-model:images="product.images"
                        :product-id="product.id"
                        :disabled="isUpdating || isDeleting"
                        @busy-change="isImagesBusy = $event"
                    />
                </div>

                <div class="flex min-w-0 flex-col gap-5">
                    <ProductPreview :product="product" class="hidden xl:flex" />

                    <ProductVisibility v-model="product.isActive" :disabled="isBusy" />

                    <button
                        type="button"
                        :disabled="isBusy"
                        class="hidden w-fit cursor-pointer rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 md:block"
                        @click="handleOpenDelete"
                    >
                        Удалить товар
                    </button>
                </div>
            </div>

            <div class="flex flex-col gap-3 md:hidden">
                <button
                    type="submit"
                    :disabled="!canSave"
                    class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span
                        v-if="isUpdating"
                        class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    {{ isUpdating ? 'Сохранение...' : 'Сохранить изменения' }}
                </button>

                <RouterLink
                    :to="{ name: 'admin-products' }"
                    class="flex w-full justify-center rounded-lg border border-border bg-surface px-5 py-3 text-sm text-white transition-colors hover:border-pink"
                >
                    Отмена
                </RouterLink>

                <button
                    type="button"
                    :disabled="isBusy"
                    class="w-full cursor-pointer rounded-lg bg-red-500/10 px-5 py-3 text-sm text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    @click="handleOpenDelete"
                >
                    Удалить товар
                </button>
            </div>
        </form>

        <ProductDeleteModal
            v-if="isDeleteModalOpen && product"
            :product="product"
            @close="isDeleteModalOpen = false"
            @deleted="handleDeleted"
        />

        <UnsavedChangesModal
            v-if="isUnsavedModalOpen"
            @confirm="confirmLeave"
            @cancel="cancelLeave"
        />
    </div>
</template>
