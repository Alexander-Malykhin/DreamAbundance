<script setup>
import UserAvatar from '@components/admin/users/UserAvatar.vue';

defineProps({
    user: {
        type: Object,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['logout']);
</script>

<template>
    <section class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-6">
        <UserAvatar :name="user.name" class="size-14 text-lg" />

        <h2 class="wrap-break-word text-lg font-semibold text-white">
            {{ user.name }}
        </h2>

        <span
            class="inline-flex w-fit items-center gap-2 rounded-full bg-mint/10 px-3 py-1 text-xs text-mint"
        >
            <span class="size-1.5 shrink-0 rounded-full bg-current" />

            Доступ активен
        </span>

        <p class="text-sm text-text-muted">Администратор</p>

        <div class="flex flex-col gap-4 border-t border-border pt-5">
            <p class="text-xs leading-relaxed text-text-muted">
                Выход завершит все ваши сессии, в том числе на других устройствах.
            </p>

            <button
                type="button"
                :disabled="disabled"
                class="w-full cursor-pointer rounded-lg border border-border bg-surface px-4 py-3 text-sm text-white transition-colors hover:border-pink hover:text-pink disabled:cursor-not-allowed disabled:opacity-40"
                @click="emit('logout')"
            >
                Выйти из аккаунта
            </button>
        </div>
    </section>
</template>
