<script setup>
import ProductStatus from './ProductStatus.vue';
import coffeeIcon from '@assets/admin/coffee.svg';
import { formatPrice, getProductImage } from '@/utils/product.js';
import BaseSkeleton from '@ui/BaseSkeleton.vue';
import { useImageLoading } from '@/composables/useImageLoading.js';

const props = defineProps({
    product: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['edit']);
const { imageElement, isImageLoading, hasImageError, onImageLoad, onImageError } = useImageLoading(
    () => getProductImage(props.product),
);
</script>

<template>
    <article
        class="rounded-xl border border-border bg-surface transition-colors hover:border-pink/30"
    >
        <button
            type="button"
            class="flex w-full cursor-pointer items-center gap-3 p-4 text-left"
            @click="emit('edit', product.id)"
        >
            <div
                class="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg"
                :aria-busy="isImageLoading"
            >
                <BaseSkeleton v-if="isImageLoading" class="absolute inset-0" />
                <img
                    v-if="getProductImage(product) && !hasImageError"
                    ref="imageElement"
                    :src="getProductImage(product)"
                    :alt="product.name"
                    width="128"
                    height="128"
                    class="relative size-full object-contain"
                    loading="lazy"
                    decoding="async"
                    @load="onImageLoad"
                    @error="onImageError"
                />

                <img v-else :src="coffeeIcon" alt="" class="size-8 opacity-40" />
            </div>

            <div class="flex min-w-0 flex-1 flex-col gap-2">
                <h3 class="wrap-break-word text-sm font-medium text-white">
                    {{ product.name }}
                </h3>

                <span class="text-xs text-text-muted">
                    {{ product.category?.name || 'Без категории' }}
                </span>

                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-sm font-semibold text-pink">
                        {{ formatPrice(product.price) }}
                    </span>

                    <ProductStatus :is-active="product.isActive" />
                </div>
            </div>
        </button>
    </article>
</template>
