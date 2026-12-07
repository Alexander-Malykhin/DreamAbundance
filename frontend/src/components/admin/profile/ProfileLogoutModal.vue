<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref } from 'vue';

import BaseModal from '@ui/BaseModal.vue';

defineProps({
    isLoading: {
        type: Boolean,
        default: false,
    },

    error: {
        type: String,
        default: null,
    },

    hasChanges: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['close', 'confirm']);

const modal = ref(null);
</script>

<template>
    <BaseModal ref="modal" title="Выйти из аккаунта?" :disabled="isLoading" @close="emit('close')">
        <div class="flex min-w-0 flex-col gap-5">
            <div class="flex items-start gap-4">
                <div
                    class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-pink/10 text-pink"
                >
                    <BaseIcon
                        name="logout-profile"
                        class="size-6"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />
                </div>

                <div class="flex min-w-0 flex-col gap-3">
                    <p class="text-sm leading-relaxed text-text-muted">
                        Выход завершит все ваши сессии, в том числе на других устройствах.
                    </p>

                    <p class="text-xs leading-relaxed text-text-muted">
                        Для повторного входа потребуется ввести email и пароль.
                    </p>
                </div>
            </div>

            <div v-if="hasChanges" class="rounded-xl border border-yellow/20 bg-yellow/10 p-4">
                <p class="text-xs leading-relaxed text-yellow">
                    У вас есть несохранённые изменения. При выходе они будут потеряны.
                </p>
            </div>

            <p
                v-if="error"
                role="alert"
                class="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-xs leading-relaxed text-red-400"
            >
                {{ error }}
            </p>
        </div>

        <template #footer>
            <div class="flex w-full flex-col-reverse gap-3 sm:flex-row">
                <button
                    type="button"
                    :disabled="isLoading"
                    class="flex-1 cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-white transition-colors hover:border-pink disabled:cursor-not-allowed disabled:opacity-40"
                    @click="modal?.close()"
                >
                    Отмена
                </button>

                <button
                    type="button"
                    :disabled="isLoading"
                    class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-4 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
                    @click="emit('confirm')"
                >
                    <span
                        v-if="isLoading"
                        class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    {{ isLoading ? 'Выходим...' : 'Выйти из аккаунта' }}
                </button>
            </div>
        </template>
    </BaseModal>
</template>
