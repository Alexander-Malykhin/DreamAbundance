<script setup>
import { computed } from 'vue';

const props = defineProps({
    name: {
        type: String,
        default: '',
    },
});

const initials = computed(() => {
    return (
        props.name
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word[0])
            .join('')
            .toUpperCase() || '?'
    );
});
</script>

<template>
    <div
        class="flex size-11 shrink-0 items-center justify-center rounded-full bg-pink/10 text-sm font-medium text-pink"
        aria-hidden="true"
    >
        {{ initials }}
    </div>
</template>
