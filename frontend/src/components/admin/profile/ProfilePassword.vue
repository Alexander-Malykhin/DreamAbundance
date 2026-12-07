<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed, ref, watch } from 'vue';

import BasePasswordInput from '@ui/BasePasswordInput.vue';

import { validatePasswordForm, isValidPasswordForm } from '@/utils/passwordForm.js';

defineProps({
    disabled: {
        type: Boolean,
        default: false,
    },

    isSaving: {
        type: Boolean,
        default: false,
    },

    error: {
        type: String,
        default: null,
    },
});

const form = defineModel({
    type: Object,
    required: true,
});

const emit = defineEmits(['save']);

const touched = ref({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
});

const errors = computed(() => {
    return validatePasswordForm(form.value);
});

const isValid = computed(() => {
    return isValidPasswordForm(form.value);
});

const getError = (key) => {
    return touched.value[key] ? errors.value[key] : null;
};

watch(
    () => Object.values(form.value).every((value) => !value),
    (isEmpty) => {
        if (isEmpty) {
            touched.value = {
                currentPassword: false,
                newPassword: false,
                confirmPassword: false,
            };
        }
    },
);
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
        <h2 class="text-lg font-semibold text-white">Смена пароля</h2>

        <form
            class="flex min-w-0 flex-col gap-5"
            :aria-busy="isSaving"
            @submit.prevent="emit('save')"
        >
            <BasePasswordInput
                v-model="form.currentPassword"
                label="Текущий пароль"
                placeholder="Введите текущий пароль"
                autocomplete="current-password"
                :disabled="disabled"
                :error="getError('currentPassword')"
                @blur="touched.currentPassword = true"
            />

            <div class="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                <BasePasswordInput
                    v-model="form.newPassword"
                    label="Новый пароль"
                    placeholder="Не менее 12 символов"
                    :disabled="disabled"
                    :error="getError('newPassword')"
                    @blur="touched.newPassword = true"
                />

                <BasePasswordInput
                    v-model="form.confirmPassword"
                    label="Повторите пароль"
                    placeholder="Введите пароль ещё раз"
                    :disabled="disabled"
                    :error="getError('confirmPassword')"
                    @blur="touched.confirmPassword = true"
                />
            </div>

            <div
                class="flex min-w-0 items-start gap-3 rounded-xl border border-yellow/10 bg-yellow/10 p-4"
            >
                <BaseIcon
                    name="alert-circle"
                    class="mt-0.5 size-5 shrink-0 text-yellow"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />

                <div class="flex min-w-0 flex-col gap-1">
                    <span class="hidden text-sm font-medium text-yellow sm:block">
                        После смены пароля войдите снова
                    </span>

                    <span class="text-sm font-medium text-yellow sm:hidden">
                        Потребуется новый вход
                    </span>

                    <p class="text-xs leading-relaxed text-text-muted">
                        После смены пароля все текущие сессии будут завершены.
                    </p>
                </div>
            </div>

            <p
                v-if="error"
                role="alert"
                class="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-400"
            >
                {{ error }}
            </p>

            <button
                type="submit"
                :disabled="!isValid || disabled || isSaving"
                class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 sm:w-fit"
            >
                <span
                    v-if="isSaving"
                    class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                />

                {{ isSaving ? 'Изменение пароля...' : 'Изменить пароль' }}
            </button>
        </form>
    </section>
</template>
