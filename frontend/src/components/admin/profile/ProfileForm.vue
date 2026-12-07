<script setup>
defineProps({
    disabled: {
        type: Boolean,
        default: false,
    },

    isSaving: {
        type: Boolean,
        default: false,
    },

    canSave: {
        type: Boolean,
        default: false,
    },

    error: {
        type: String,
        default: null,
    },
});

const profile = defineModel({
    type: Object,
    required: true,
});

const emit = defineEmits(['save']);
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
        <h2 class="text-lg font-semibold text-white">Личные данные</h2>

        <form class="flex flex-col gap-5" :aria-busy="isSaving" @submit.prevent="emit('save')">
            <div class="flex min-w-0 flex-col gap-2">
                <label for="profile-name" class="text-xs font-medium text-white"> Ваше имя </label>

                <input
                    id="profile-name"
                    v-model="profile.name"
                    type="text"
                    autocomplete="name"
                    placeholder="Ваше имя"
                    maxlength="255"
                    required
                    :disabled="disabled"
                    class="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                />
            </div>

            <div class="flex min-w-0 flex-col gap-2">
                <label for="profile-email" class="text-xs font-medium text-white"> Email </label>

                <input
                    id="profile-email"
                    v-model="profile.email"
                    type="email"
                    autocomplete="email"
                    placeholder="admin@example.com"
                    maxlength="255"
                    required
                    :disabled="disabled"
                    class="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                />
            </div>

            <p
                v-if="error"
                role="alert"
                class="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400"
            >
                {{ error }}
            </p>

            <button
                type="submit"
                :disabled="disabled || !canSave"
                class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 sm:w-fit"
            >
                <span
                    v-if="isSaving"
                    class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                />

                {{ isSaving ? 'Сохранение...' : 'Сохранить профиль' }}
            </button>
        </form>
    </section>
</template>
