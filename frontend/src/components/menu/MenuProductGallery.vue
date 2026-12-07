<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed, ref, watch } from 'vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';
import { useImageLoading } from '@/composables/useImageLoading.js';

const props = defineProps({
    images: {
        type: Array,
        default: () => [],
    },

    name: {
        type: String,
        default: '',
    },
});

const activeIndex = ref(0);
const touchStart = ref(null);
const failedImages = ref([]);

const availableImages = computed(() => {
    return props.images.filter((image) => image.path && !failedImages.value.includes(image.path));
});

const activeImage = computed(() => {
    return availableImages.value[activeIndex.value] ?? null;
});

const { imageElement, isImageLoading, hasImageError, onImageLoad, onImageError } = useImageLoading(
    () => activeImage.value?.path,
);

const hasMultipleImages = computed(() => {
    return availableImages.value.length > 1;
});

const selectImage = (index) => {
    if (index < 0 || index >= availableImages.value.length) {
        return;
    }

    activeIndex.value = index;
};

const nextImage = () => {
    if (!hasMultipleImages.value) return;

    activeIndex.value = (activeIndex.value + 1) % availableImages.value.length;
};

const previousImage = () => {
    if (!hasMultipleImages.value) return;

    activeIndex.value =
        (activeIndex.value - 1 + availableImages.value.length) % availableImages.value.length;
};

const handleImageError = (path) => {
    if (!failedImages.value.includes(path)) {
        failedImages.value.push(path);
    }

    activeIndex.value = Math.max(0, Math.min(activeIndex.value, availableImages.value.length - 1));
};

const handleImageRequestError = (event) => {
    onImageError(event);
    handleImageError(event.target.dataset.path);
};

watch(hasImageError, (failed) => {
    if (failed && activeImage.value) handleImageError(activeImage.value.path);
});

const handleTouchStart = (event) => {
    const touch = event.changedTouches[0];
    touchStart.value = touch ? { x: touch.clientX, y: touch.clientY } : null;
};

const handleTouchEnd = (event) => {
    const start = touchStart.value;
    const touch = event.changedTouches[0];
    touchStart.value = null;
    if (!start || !touch) return;

    const distanceX = touch.clientX - start.x;
    const distanceY = touch.clientY - start.y;
    if (Math.abs(distanceX) < 50 || Math.abs(distanceX) <= Math.abs(distanceY)) return;

    if (distanceX < 0) nextImage();
    else previousImage();
};

watch(
    () => props.images,
    () => {
        activeIndex.value = 0;
        failedImages.value = [];
    },
);
</script>

<template>
    <div class="flex min-w-0 flex-col gap-4" role="group" aria-label="Фотографии товара">
        <div
            class="relative isolate flex aspect-square touch-pan-y items-center justify-center overflow-hidden rounded-2xl border border-border-subtle bg-background select-none"
            tabindex="0"
            :aria-busy="isImageLoading"
            @keydown.left.prevent="previousImage"
            @keydown.right.prevent="nextImage"
            @touchstart.passive="handleTouchStart"
            @touchend.passive="handleTouchEnd"
            @touchcancel="touchStart = null"
        >
            <BaseSkeleton v-if="isImageLoading" class="absolute inset-0 rounded-2xl" />
            <Transition
                enter-active-class="transition duration-300 ease-out motion-reduce:transition-none"
                leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
                enter-from-class="opacity-0 scale-95"
                leave-to-class="opacity-0"
            >
                <img
                    v-if="activeImage"
                    :key="activeImage.path"
                    ref="imageElement"
                    :src="activeImage.path"
                    :data-path="activeImage.path"
                    :alt="`${name} — фото ${activeIndex + 1}`"
                    width="800"
                    height="800"
                    decoding="async"
                    draggable="false"
                    class="absolute inset-0 size-full object-contain"
                    @load="onImageLoad"
                    @error="handleImageRequestError"
                />
            </Transition>

            <div v-if="!activeImage" class="flex flex-col items-center gap-4 text-text-muted">
                <BaseIcon
                    name="cup"
                    class="size-20 text-pink/30"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />

                <span class="text-xs"> Фотография пока отсутствует </span>
            </div>

            <template v-if="hasMultipleImages">
                <button
                    type="button"
                    aria-label="Предыдущая фотография"
                    class="absolute top-1/2 left-3 z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/80 text-white backdrop-blur-sm transition-colors hover:border-pink hover:text-pink"
                    @click="previousImage"
                >
                    <BaseIcon
                        name="chevron-left"
                        class="size-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />
                </button>

                <button
                    type="button"
                    aria-label="Следующая фотография"
                    class="absolute top-1/2 right-3 z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background/80 text-white backdrop-blur-sm transition-colors hover:border-pink hover:text-pink"
                    @click="nextImage"
                >
                    <BaseIcon
                        name="chevron-right"
                        class="size-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />
                </button>

                <span
                    class="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-background/80 px-3 py-1 text-xs text-white backdrop-blur-sm"
                    aria-live="polite"
                >
                    {{ activeIndex + 1 }} / {{ availableImages.length }}
                </span>
            </template>
        </div>

        <div
            v-if="hasMultipleImages"
            class="flex min-w-0 gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
            <button
                v-for="(image, index) in availableImages"
                :key="image.id ?? image.path"
                type="button"
                :aria-label="`Показать фотографию ${index + 1}`"
                :aria-pressed="activeIndex === index"
                class="size-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-colors sm:size-20"
                :class="
                    activeIndex === index ? 'border-pink' : 'border-border hover:border-pink/50'
                "
                @click="selectImage(index)"
            >
                <img
                    :src="image.path"
                    alt=""
                    width="160"
                    height="160"
                    loading="lazy"
                    decoding="async"
                    class="size-full object-cover"
                    @error="handleImageError(image.path)"
                />
            </button>
        </div>
    </div>
</template>
