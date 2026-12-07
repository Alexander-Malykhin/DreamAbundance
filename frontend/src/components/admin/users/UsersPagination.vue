<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed } from 'vue';

const props = defineProps({
    pagination: {
        type: Object,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['change-page']);

const firstItem = computed(() => {
    if (!props.pagination.total) return 0;

    return (props.pagination.page - 1) * props.pagination.limit + 1;
});

const lastItem = computed(() => {
    return Math.min(props.pagination.page * props.pagination.limit, props.pagination.total);
});
</script>

<template>
    <nav
        v-if="pagination.totalPages > 1"
        aria-label="Пагинация администраторов"
        class="flex flex-col items-center justify-between gap-4 border-t border-border p-4 sm:flex-row sm:px-6"
    >
        <p class="text-xs text-text-muted">
            Показано {{ firstItem }}–{{ lastItem }} из {{ pagination.total }}
        </p>

        <div class="flex items-center gap-3">
            <button
                type="button"
                aria-label="Предыдущая страница"
                :disabled="disabled || pagination.page <= 1"
                class="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border text-white transition-colors hover:border-pink disabled:cursor-not-allowed disabled:opacity-30"
                @click="emit('change-page', pagination.page - 1)"
            >
                <BaseIcon
                    name="chevron-left"
                    class="size-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />
            </button>

            <span class="whitespace-nowrap text-xs text-text-muted">
                {{ pagination.page }} / {{ pagination.totalPages }}
            </span>

            <button
                type="button"
                aria-label="Следующая страница"
                :disabled="disabled || pagination.page >= pagination.totalPages"
                class="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border text-white transition-colors hover:border-pink disabled:cursor-not-allowed disabled:opacity-30"
                @click="emit('change-page', pagination.page + 1)"
            >
                <BaseIcon
                    name="chevron-right"
                    class="size-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />
            </button>
        </div>
    </nav>
</template>
