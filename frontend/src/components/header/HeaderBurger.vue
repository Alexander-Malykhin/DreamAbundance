<script setup>
defineProps({ open: Boolean });
defineEmits(['toggle']);
</script>

<template>
    <button
        type="button"
        class="burger relative flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-transparent text-pink transition-colors hover:border-pink lg:hidden"
        :aria-label="open ? 'Закрыть меню' : 'Открыть меню'"
        :aria-expanded="open"
        aria-controls="mobile-menu"
        @click="$emit('toggle')"
    >
        <span
            class="absolute h-0.5 w-5 rounded-full bg-current transition-transform duration-300 motion-reduce:transition-none"
            :class="open ? 'rotate-45' : '-translate-y-1'"
            aria-hidden="true"
        />
        <span
            class="absolute h-0.5 w-5 rounded-full bg-current transition-transform duration-300 motion-reduce:transition-none"
            :class="open ? '-rotate-45' : 'translate-y-1'"
            aria-hidden="true"
        />
    </button>
</template>
