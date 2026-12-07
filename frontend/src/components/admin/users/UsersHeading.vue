<script setup>
defineProps({
    total: {
        type: Number,
        default: 0,
    },

    active: {
        type: Number,
        default: 0,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['create']);
</script>

<template>
    <div class="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div class="flex min-w-0 flex-col gap-2">
            <h1 class="text-2xl font-bold tracking-tight text-white md:text-3xl">Администраторы</h1>

            <p class="hidden text-sm text-text-muted xl:block">
                У всех администраторов одинаковый доступ к каталогу.
            </p>

            <p class="text-xs text-text-muted xl:hidden">
                Всего: {{ total }} · Активных: {{ active }}
            </p>
        </div>

        <button
            type="button"
            :disabled="disabled"
            class="inline-flex w-full shrink-0 cursor-pointer items-center justify-center rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-pink/85 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
            @click="emit('create')"
        >
            <span class="md:hidden xl:inline"> Добавить администратора </span>

            <span class="hidden md:inline xl:hidden"> Добавить </span>
        </button>
    </div>
</template>
