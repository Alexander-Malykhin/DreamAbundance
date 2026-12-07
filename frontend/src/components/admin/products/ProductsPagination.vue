<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed } from 'vue';

const props = defineProps({
    pagination: {
        type: Object,
        required: true,
    },

    isLoading: {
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

const pages = computed(() => {
    const { page, totalPages } = props.pagination;

    const result = [];

    for (let index = 1; index <= totalPages; index++) {
        if (index === 1 || index === totalPages || Math.abs(index - page) <= 1) {
            result.push(index);
        } else if (result[result.length - 1] !== '...') {
            result.push('...');
        }
    }

    return result;
});

const changePage = (page) => {
    if (
        props.isLoading ||
        page < 1 ||
        page > props.pagination.totalPages ||
        page === props.pagination.page
    ) {
        return;
    }

    emit('change-page', page);
};
</script>

<template>
    <nav
        v-if="pagination.totalPages > 1"
        aria-label="Пагинация товаров"
        class="flex flex-wrap items-center justify-between gap-3 py-4 md:border-t md:border-border md:px-5"
    >
        <span class="text-xs text-text-muted">
            {{ firstItem }}–{{ lastItem }} из {{ pagination.total }}
        </span>

        <div class="flex items-center gap-1 sm:gap-2">
            <button
                type="button"
                aria-label="Предыдущая страница"
                :disabled="pagination.page <= 1 || isLoading"
                class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/5 hover:text-pink disabled:cursor-not-allowed disabled:opacity-30 sm:size-9"
                @click="changePage(pagination.page - 1)"
            >
                <BaseIcon
                    name="chevron-left-up"
                    class="size-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />
            </button>

            <template v-for="(page, index) in pages" :key="index">
                <span v-if="page === '...'" class="px-1 text-xs text-text-muted"> … </span>

                <button
                    v-else
                    type="button"
                    :aria-label="`Страница ${page}`"
                    :aria-current="pagination.page === page ? 'page' : undefined"
                    :disabled="isLoading"
                    class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-xs font-medium transition-colors sm:size-9"
                    :class="
                        pagination.page === page
                            ? 'bg-pink text-on-accent'
                            : 'text-text-muted hover:bg-pink/10 hover:text-pink'
                    "
                    @click="changePage(page)"
                >
                    {{ page }}
                </button>
            </template>

            <button
                type="button"
                aria-label="Следующая страница"
                :disabled="pagination.page >= pagination.totalPages || isLoading"
                class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/5 hover:text-pink disabled:cursor-not-allowed disabled:opacity-30 sm:size-9"
                @click="changePage(pagination.page + 1)"
            >
                <BaseIcon
                    name="chevron-right-up"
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
