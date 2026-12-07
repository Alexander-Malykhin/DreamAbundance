<script setup>
defineProps({
    isActive: {
        type: Boolean,
        required: true,
    },

    isCurrentUser: {
        type: Boolean,
        default: false,
    },
});
</script>

<template>
    <span
        class="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs"
        :class="isActive ? 'bg-mint/10 text-mint' : 'bg-white/5 text-text-muted'"
    >
        <span class="size-1.5 shrink-0 rounded-full bg-current" />

        {{ isCurrentUser ? 'Это вы' : isActive ? 'Активен' : 'Отключён' }}
    </span>
</template>
