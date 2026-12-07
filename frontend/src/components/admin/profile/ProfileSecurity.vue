<script setup>
defineProps({
    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['logout']);
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
        <h2 class="text-lg font-semibold text-white">Сессии</h2>

        <p class="text-sm leading-relaxed text-text-muted">
            Выход завершит все ваши сессии, в том числе на других устройствах.
        </p>

        <button
            type="button"
            :disabled="disabled"
            class="w-full cursor-pointer rounded-lg border border-border bg-surface px-5 py-3 text-sm text-white transition-colors hover:border-pink hover:text-pink disabled:cursor-not-allowed disabled:opacity-40 sm:w-fit"
            @click="emit('logout')"
        >
            Выйти из аккаунта
        </button>
    </section>
</template>
