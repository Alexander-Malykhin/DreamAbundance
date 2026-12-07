<script setup>
import BaseSkeleton from '@ui/BaseSkeleton.vue';

defineProps({
    count: { type: Number, default: 4 },
});
</script>

<template>
    <div aria-hidden="true" class="flex flex-col gap-3">
        <div
            v-for="index in count"
            :key="index"
            class="flex min-h-20 items-center gap-4 rounded-xl border border-border-subtle bg-surface p-4"
        >
            <BaseSkeleton class="size-12 shrink-0" />
            <div class="flex min-w-0 flex-1 flex-col gap-3">
                <BaseSkeleton class="h-4 w-3/4 max-w-48" />
                <BaseSkeleton class="h-3 w-1/2 max-w-28" />
            </div>
            <BaseSkeleton class="hidden h-4 w-20 md:block" />
            <BaseSkeleton class="hidden h-7 w-24 rounded-full xl:block" />
            <BaseSkeleton class="size-8 shrink-0" />
        </div>
    </div>
</template>
