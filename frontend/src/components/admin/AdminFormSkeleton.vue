<script setup>
import BaseSkeleton from '@ui/BaseSkeleton.vue';
</script>

<template>
    <div
        aria-hidden="true"
        class="flex flex-col gap-6 rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
        <BaseSkeleton class="h-6 w-40 max-w-full" />
        <div v-for="index in 3" :key="index" class="flex flex-col gap-2">
            <BaseSkeleton class="h-4 w-24" />
            <BaseSkeleton class="h-11 w-full" />
        </div>
        <BaseSkeleton class="h-24 w-full" />
        <BaseSkeleton class="h-11 w-40 max-w-full" />
    </div>
</template>
