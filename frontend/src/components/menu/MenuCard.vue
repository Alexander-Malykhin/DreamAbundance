<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { useImageLoading } from '@/composables/useImageLoading.js';

import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import BaseButton from '@ui/BaseButton.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';

const props = defineProps({
    item: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['select']);

const { imageElement, isImageLoading, hasImageError, onImageLoad, onImageError } = useImageLoading(
    () => props.item.image,
);
</script>

<template>
    <article
        class="group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-linear-to-br from-surface-raised to-surface-deep p-5 transition duration-300 hover:-translate-y-1 hover:border-pink/50 motion-reduce:transform-none motion-reduce:transition-none sm:p-6"
        :aria-labelledby="`card-${item.id}`"
    >
        <div
            class="pointer-events-none absolute inset-0 -z-10 bg-radial to-transparent"
            :class="{
                'from-pink/10': item.accent === 'pink',
                'from-mint/10': item.accent === 'mint',
                'from-mango/10': item.accent === 'mango',
                'from-coffee/10': item.accent === 'coffee',
            }"
            aria-hidden="true"
        />

        <div
            class="flex items-center justify-between gap-3 text-xs tracking-widest text-text-muted uppercase"
        >
            <span class="min-w-0 truncate">
                {{ item.categoryLabel }}
            </span>

            <span
                class="shrink-0 text-base"
                :class="{
                    'text-pink': item.accent === 'pink',
                    'text-mint': item.accent === 'mint',
                    'text-mango': item.accent === 'mango',
                    'text-coffee': item.accent === 'coffee',
                }"
                aria-hidden="true"
            >
                ✧
            </span>
        </div>

        <div
            class="relative my-4 flex aspect-square min-w-0 items-center justify-center overflow-hidden rounded-xl"
            :aria-busy="isImageLoading"
        >
            <Transition name="photo">
                <BaseSkeleton v-if="isImageLoading" class="absolute inset-0 rounded-xl" />
            </Transition>
            <img
                v-if="item.image && !hasImageError"
                ref="imageElement"
                :src="item.image"
                :alt="item.alt || item.name"
                width="440"
                height="440"
                loading="lazy"
                decoding="async"
                draggable="false"
                class="relative size-full select-none rounded-xl object-cover transition-[opacity,scale] duration-300 group-hover:scale-105 motion-reduce:scale-100 motion-reduce:transition-none"
                :class="isImageLoading && 'opacity-0'"
                @load="onImageLoad"
                @error="onImageError"
            />

            <div
                v-else
                class="flex size-full flex-col items-center justify-center gap-4 rounded-xl border border-border-subtle bg-background/50"
            >
                <BaseIcon
                    name="cup"
                    class="size-16 text-pink/30"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />

                <span class="text-xs tracking-widest text-text-muted uppercase">
                    Мечта изобилия
                </span>
            </div>
        </div>

        <BaseHeading
            :id="`card-${item.id}`"
            as="h3"
            size="card"
            class="line-clamp-2 min-h-14 wrap-break-word"
        >
            {{ item.name }}
        </BaseHeading>

        <BaseText size="small" class="mt-2 mb-6 line-clamp-2 min-h-12">
            {{ item.note || item.description || 'Попробуйте свой любимый вкус.' }}
        </BaseText>

        <div class="mt-auto flex items-center justify-between gap-4">
            <p class="min-w-0 text-xl font-semibold tracking-tight">
                {{ item.price }}
            </p>

            <BaseButton
                theme="icon"
                :aria-label="`Посмотреть ${item.name}`"
                @click="emit('select', item)"
            >
                <span aria-hidden="true">+</span>
            </BaseButton>
        </div>
    </article>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
    .photo-leave-active {
        transition: opacity 220ms;
        animation: none;
    }
    .photo-leave-to {
        opacity: 0;
    }
}
</style>
