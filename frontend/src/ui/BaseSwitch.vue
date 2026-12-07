<script setup>
defineProps({
    modelValue: {
        type: Boolean,
        default: false,
    },

    disabled: {
        type: Boolean,
        default: false,
    },

    label: {
        type: String,
        default: 'Переключить состояние',
    },
});

const emit = defineEmits(['update:modelValue']);
</script>

<template>
    <button
        type="button"
        role="switch"
        :aria-label="label"
        :aria-checked="modelValue"
        :disabled="disabled"
        class="relative flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint disabled:cursor-not-allowed disabled:opacity-50"
        :class="modelValue ? 'bg-mint' : 'bg-white/15'"
        @click="emit('update:modelValue', !modelValue)"
    >
        <span
            class="size-4 rounded-full transition-transform duration-300 ease-in-out motion-reduce:transition-none"
            :class="modelValue ? 'translate-x-5 bg-background' : 'translate-x-0 bg-white'"
        />
    </button>
</template>
