<script setup>
import BaseSkeleton from '@ui/BaseSkeleton.vue';
</script>

<template>
    <div
        aria-hidden="true"
        class="shimmer relative flex h-full flex-col overflow-hidden rounded-2xl border border-border-subtle bg-linear-to-br from-surface-raised to-surface-deep p-5 sm:p-6"
    >
        <BaseSkeleton class="h-6 w-1/2" />
        <BaseSkeleton class="my-4 aspect-square w-full rounded-xl" />
        <div class="flex min-h-14 flex-col gap-2">
            <BaseSkeleton class="h-5 w-full" />
            <BaseSkeleton class="h-5 w-2/3" />
        </div>
        <div class="mt-2 mb-6 flex min-h-12 flex-col gap-2">
            <BaseSkeleton class="h-4 w-full" />
            <BaseSkeleton class="h-4 w-4/5" />
        </div>
        <div class="mt-auto flex items-center justify-between gap-4">
            <BaseSkeleton class="h-6 w-20" />
            <BaseSkeleton class="size-11 rounded-full" />
        </div>
    </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
    .shimmer::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(110deg, transparent 30%, #ffcae40c 50%, transparent 70%);
        transform: translateX(-100%);
        animation: sweep 1.65s ease-in-out infinite;
    }
}
@keyframes sweep {
    to {
        transform: translateX(100%);
    }
}
</style>
