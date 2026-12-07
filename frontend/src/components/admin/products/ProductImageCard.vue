<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';
import { useImageLoading } from '@/composables/useImageLoading.js';
const props = defineProps({
    image: {
        type: Object,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },

    maxSort: {
        type: Number,
        default: 10,
    },
});

const emit = defineEmits(['set-main', 'change-sort', 'delete']);
const { imageElement, isImageLoading, hasImageError, onImageLoad, onImageError } = useImageLoading(
    () => props.image.path,
);

const handleSortChange = (event) => {
    const sort = Number(event.target.value);

    event.target.value = Math.max(1, props.image.sort);

    if (props.disabled || !Number.isInteger(sort) || sort < 1 || sort > props.maxSort) {
        return;
    }

    emit('change-sort', props.image.id, sort);
};
</script>

<template>
    <article
        class="flex h-full min-w-0 flex-col gap-3 rounded-xl border bg-background p-3 transition-colors duration-200"
        :class="image.isMain ? 'border-mint/50' : 'border-border hover:border-pink/40'"
    >
        <div
            class="relative flex aspect-square min-w-0 items-center justify-center overflow-hidden rounded-lg"
            :aria-busy="isImageLoading"
        >
            <BaseSkeleton v-if="isImageLoading" class="absolute inset-0" />
            <img
                v-if="!hasImageError"
                ref="imageElement"
                :src="image.path"
                alt="Фотография товара"
                width="600"
                height="600"
                loading="lazy"
                decoding="async"
                draggable="false"
                class="pointer-events-none relative size-full object-contain select-none"
                @load="onImageLoad"
                @error="onImageError"
            />
            <p v-else class="p-4 text-center text-xs text-text-muted">Не удалось загрузить фото</p>

            <div
                v-if="maxSort > 1"
                class="absolute top-2 right-2 flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted"
                aria-hidden="true"
            >
                <BaseIcon name="grip" class="size-4" fill="currentColor" stroke="none" />
            </div>
        </div>

        <div class="mt-auto flex flex-col gap-3">
            <span v-if="image.isMain" class="flex items-center gap-2 text-xs font-medium text-mint">
                <span class="size-1.5 rounded-full bg-mint" />

                Главное фото
            </span>

            <button
                v-else
                type="button"
                :disabled="disabled"
                class="w-fit cursor-pointer text-left text-xs text-text-muted transition-colors hover:text-mint disabled:cursor-not-allowed disabled:opacity-50"
                @click="emit('set-main', image.id)"
            >
                Сделать главным
            </button>

            <div class="flex items-center justify-between gap-3">
                <label :for="`image-sort-${image.id}`" class="text-xs text-text-muted">
                    Порядок
                </label>

                <input
                    :id="`image-sort-${image.id}`"
                    :value="Math.max(1, image.sort)"
                    type="number"
                    min="1"
                    :max="maxSort"
                    step="1"
                    required
                    :disabled="disabled"
                    class="w-16 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-white outline-none transition-colors focus:border-pink disabled:opacity-50"
                    @change="handleSortChange"
                />
            </div>

            <button
                type="button"
                :disabled="disabled"
                class="w-full cursor-pointer rounded-lg border border-red-500/10 px-3 py-2 text-xs text-red-400 transition-colors hover:border-red-500/30 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                @click="emit('delete', image)"
            >
                Удалить фото
            </button>
        </div>
    </article>
</template>
