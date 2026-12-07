<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, onMounted } from 'vue';
import { storeToRefs } from 'pinia';

import { useProductsStore } from '@/stores/products.js';
import { formatPrice, getProductImage } from '@/utils/product.js';

import coffeeIcon from '@assets/admin/coffee.svg';

const props = defineProps({
    product: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['close', 'deleted']);

const productsStore = useProductsStore();

const { isDeleting, deleteError } = storeToRefs(productsStore);

const dialog = ref(null);

onMounted(() => {
    deleteError.value = null;

    dialog.value.showModal();
});

const handleClose = () => {
    if (isDeleting.value) return;

    dialog.value.close();

    emit('close');
};

const handleDelete = async () => {
    const success = await productsStore.deleteProduct(props.product.id);

    if (success) {
        dialog.value.close();

        emit('deleted');
    }
};
</script>

<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-labelledby="delete-product-title"
            aria-describedby="delete-product-description"
            class="fixed inset-0 m-auto max-h-dvh w-11/12 max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm sm:p-8"
            @cancel.prevent="handleClose"
            @click.self="handleClose"
        >
            <div class="flex flex-col gap-6">
                <div class="flex items-start justify-between gap-4">
                    <div
                        class="flex size-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400"
                    >
                        <BaseIcon
                            name="trash"
                            class="size-6"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                        />
                    </div>

                    <button
                        type="button"
                        aria-label="Закрыть окно"
                        :disabled="isDeleting"
                        class="cursor-pointer rounded-lg p-2 text-text-muted transition-colors hover:bg-white/5 hover:text-pink disabled:opacity-50"
                        @click="handleClose"
                    >
                        <BaseIcon
                            name="close"
                            class="size-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            aria-hidden="true"
                        />
                    </button>
                </div>

                <div class="flex flex-col gap-3">
                    <h2 id="delete-product-title" class="text-xl font-semibold text-white">
                        Удалить товар?
                    </h2>

                    <p
                        id="delete-product-description"
                        class="text-sm leading-relaxed text-text-muted"
                    >
                        Товар будет удалён из каталога вместе со всеми фотографиями. Это действие
                        нельзя отменить.
                    </p>
                </div>

                <div
                    class="flex items-center gap-4 rounded-xl border border-border bg-background p-4"
                >
                    <div class="flex size-16 shrink-0 items-center justify-center">
                        <img
                            v-if="getProductImage(product)"
                            :src="getProductImage(product)"
                            :alt="product.name"
                            class="size-full object-contain"
                        />

                        <img v-else :src="coffeeIcon" alt="" class="size-8 opacity-40" />
                    </div>

                    <div class="flex min-w-0 flex-col gap-2">
                        <span class="wrap-break-word text-sm font-medium text-white">
                            {{ product.name }}
                        </span>

                        <span class="text-xs text-text-muted"> ID {{ product.id }} </span>

                        <span class="text-sm font-semibold text-pink">
                            {{ formatPrice(product.price) }}
                        </span>
                    </div>
                </div>

                <div
                    class="rounded-xl border border-pink/10 bg-pink/5 p-4 text-xs leading-relaxed text-text-muted"
                >
                    Если вы хотите временно убрать товар из меню, достаточно отключить его
                    публикацию.
                </div>

                <p
                    v-if="deleteError"
                    role="alert"
                    class="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
                >
                    {{ deleteError }}
                </p>

                <div class="flex flex-col-reverse gap-3 sm:flex-row">
                    <button
                        type="button"
                        autofocus
                        :disabled="isDeleting"
                        class="flex-1 cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-white transition-colors hover:border-pink disabled:opacity-50"
                        @click="handleClose"
                    >
                        Отмена
                    </button>

                    <button
                        type="button"
                        :disabled="isDeleting"
                        class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        @click="handleDelete"
                    >
                        <span
                            v-if="isDeleting"
                            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />

                        {{ isDeleting ? 'Удаление...' : 'Удалить товар' }}
                    </button>
                </div>
            </div>
        </dialog>
    </Teleport>
</template>
