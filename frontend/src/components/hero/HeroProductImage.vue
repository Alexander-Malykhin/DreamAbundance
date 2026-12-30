<script setup>
import { ref, watch } from 'vue';
import BaseIcon from '@ui/BaseIcon.vue';

const props = defineProps({
    item: { type: Object, default: null },
    decorative: { type: Boolean, default: false },
});
const failed = ref(false);
watch(
    () => props.item?.image,
    () => {
        failed.value = false;
    },
);
</script>

<template>
    <div
        class="flex min-w-0 items-center justify-center overflow-hidden rounded-2xl"
        :class="{ 'hero-drink': !decorative && item?.image && !failed }"
    >
        <img
            v-if="item?.image && !failed"
            :src="item.image"
            :alt="decorative ? '' : item.name"
            width="800"
            height="800"
            :loading="decorative ? 'lazy' : 'eager'"
            :fetchpriority="decorative ? undefined : 'high'"
            decoding="async"
            draggable="false"
            class="size-full rounded-2xl object-contain"
            @error="failed = true"
        />
        <div v-else class="flex size-full items-center justify-center rounded-2xl bg-surface/50">
            <BaseIcon name="cup" class="size-1/3 text-pink/40" />
            <span v-if="!decorative" class="sr-only">Фотография пока отсутствует</span>
        </div>
    </div>
</template>

<style scoped>
.hero-drink {
    transform-origin: 50% 56%;
    rotate: -10deg;
}

@media (prefers-reduced-motion: no-preference) {
    .hero-drink {
        animation:
            lift var(--drink-cycle) ease-in-out infinite,
            sway 6.2s ease-in-out -1.3s infinite;
    }
}

@keyframes lift {
    0%,
    100% {
        translate: 0 1.4%;
    }
    50% {
        translate: 0 -2.6%;
    }
}

@keyframes sway {
    0%,
    100% {
        rotate: -7.5deg;
    }
    50% {
        rotate: -13deg;
    }
}
</style>
