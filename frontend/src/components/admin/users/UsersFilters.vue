<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, watch, onBeforeUnmount } from 'vue';

const props = defineProps({
    filters: {
        type: Object,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['change']);

const search = ref(props.filters.search ?? '');

let searchTimeout = null;

const clearSearchTimeout = () => {
    clearTimeout(searchTimeout);
};

const handleSearch = () => {
    clearSearchTimeout();

    searchTimeout = setTimeout(() => {
        if (props.disabled) return;

        emit('change', {
            search: search.value.trim(),
        });
    }, 350);
};

const handleStatus = (event) => {
    clearSearchTimeout();

    const value = event.target.value;

    emit('change', {
        search: search.value.trim(),
        isActive: value === '' ? null : value === 'true',
    });
};

watch(
    () => props.filters.search,
    (value) => {
        search.value = value ?? '';
    },
);

onBeforeUnmount(clearSearchTimeout);
</script>

<template>
    <div class="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-5">
        <div class="flex min-w-0 flex-col gap-2 xl:col-span-3">
            <label for="users-search" class="text-xs font-medium text-white"> Поиск </label>

            <div class="relative">
                <input
                    id="users-search"
                    v-model="search"
                    type="search"
                    placeholder="Имя или email"
                    :disabled="disabled"
                    class="w-full rounded-lg border border-border bg-surface py-3 pr-12 pl-4 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                    @input="handleSearch"
                />

                <BaseIcon
                    name="search"
                    class="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-text-muted"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    aria-hidden="true"
                />
            </div>
        </div>

        <div class="hidden min-w-0 flex-col gap-2 xl:col-span-2 xl:flex">
            <label for="users-status" class="text-xs font-medium text-white"> Доступ </label>

            <div class="relative">
                <select
                    id="users-status"
                    :value="filters.isActive === null ? '' : String(filters.isActive)"
                    :disabled="disabled"
                    class="w-full cursor-pointer appearance-none rounded-lg border border-border bg-surface py-3 pr-12 pl-4 text-sm text-white outline-none transition-colors focus:border-pink disabled:opacity-50"
                    @change="handleStatus"
                >
                    <option value="">Все учётные записи</option>
                    <option value="true">Активные</option>
                    <option value="false">Отключённые</option>
                </select>

                <BaseIcon
                    name="chevron-down"
                    class="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-text-muted"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />
            </div>
        </div>
    </div>
</template>
