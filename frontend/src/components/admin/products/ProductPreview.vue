<script setup>
import coffeeIcon from '@assets/admin/coffee.svg';
import ProductStatus from './ProductStatus.vue';
import { formatPrice, getProductImage } from '@/utils/product.js';
import BaseSkeleton from '@ui/BaseSkeleton.vue';
import { useImageLoading } from '@/composables/useImageLoading.js';

const props = defineProps({
    product: {
        type: Object,
        required: true,
    },
});
const { imageElement, isImageLoading, hasImageError, onImageLoad, onImageError } = useImageLoading(
    () => getProductImage(props.product),
);
</script>

<template>
    <section class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-5">
        <span class="text-xs tracking-widest text-text-muted uppercase"> Карточка на сайте </span>

        <div
            class="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-background"
            :aria-busy="isImageLoading"
        >
            <BaseSkeleton v-if="isImageLoading" class="absolute inset-0 rounded-xl" />
            <img
                v-if="getProductImage(product) && !hasImageError"
                ref="imageElement"
                :src="getProductImage(product)"
                :alt="product.name"
                width="440"
                height="440"
                decoding="async"
                class="relative size-full object-contain p-6"
                @load="onImageLoad"
                @error="onImageError"
            />

            <img v-else :src="coffeeIcon" alt="" class="size-10 opacity-50" />
        </div>

        <div class="flex min-w-0 flex-col gap-3">
            <h3 class="wrap-break-word text-lg font-semibold text-white">
                {{ product.name.trim() || 'Название товара' }}
            </h3>

            <p class="line-clamp-3 text-sm leading-relaxed text-text-muted">
                {{ product.description?.trim() || 'Описание появится здесь' }}
            </p>

            <div class="flex flex-wrap items-center justify-between gap-3">
                <strong class="text-2xl font-bold text-pink">
                    {{ formatPrice(product.price || 0) }}
                </strong>

                <ProductStatus :is-active="product.isActive" />
            </div>
        </div>
    </section>
</template>
