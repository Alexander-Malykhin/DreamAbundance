<script setup>
defineProps({
    isActive: {
        type: Boolean,
        required: true,
    },
});
</script>

<template>
    <span
        class="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium"
        :class="isActive ? 'bg-mint/15 text-mint' : 'bg-white/5 text-text-muted'"
    >
        <span class="size-1.5 rounded-full bg-current"></span>

        {{ isActive ? 'На сайте' : 'Скрыт' }}
    </span>
</template>
