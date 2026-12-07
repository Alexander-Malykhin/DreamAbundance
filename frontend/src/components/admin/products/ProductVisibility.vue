<script setup>
import BaseSwitch from '@ui/BaseSwitch.vue';

defineProps({
    modelValue: {
        type: Boolean,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['update:modelValue']);
</script>

<template>
    <section class="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div class="flex items-center justify-between gap-4">
            <h2 class="text-sm font-medium text-white">Показывать на сайте</h2>

            <BaseSwitch
                :model-value="modelValue"
                :disabled="disabled"
                label="Показывать товар на сайте"
                @update:model-value="emit('update:modelValue', $event)"
            />
        </div>

        <p class="text-xs leading-relaxed text-text-muted">
            Скрытый товар останется в админке. Его можно опубликовать снова.
        </p>
    </section>
</template>
