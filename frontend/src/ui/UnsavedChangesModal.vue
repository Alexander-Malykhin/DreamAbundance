<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref } from 'vue';

import BaseModal from './BaseModal.vue';

const emit = defineEmits(['confirm', 'cancel']);

const modal = ref(null);
const isConfirmed = ref(false);

const handleConfirm = () => {
    isConfirmed.value = true;

    modal.value?.close();
};

const handleCancel = () => {
    modal.value?.close();
};

const handleClose = () => {
    if (isConfirmed.value) {
        emit('confirm');

        return;
    }

    emit('cancel');
};
</script>

<template>
    <BaseModal ref="modal" title="Несохранённые изменения" @close="handleClose">
        <div class="flex flex-col gap-5">
            <div class="flex items-start gap-4">
                <div
                    class="flex size-12 shrink-0 items-center justify-center rounded-xl border border-yellow/20 bg-yellow/10 text-yellow"
                >
                    <BaseIcon
                        name="warning-rounded"
                        class="size-6"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />
                </div>

                <div class="flex min-w-0 flex-col gap-2">
                    <h3 class="font-semibold text-white">Покинуть страницу?</h3>

                    <p class="text-sm leading-relaxed text-text-muted">
                        Вы внесли изменения, которые ещё не сохранили. Если покинуть страницу, эти
                        изменения будут потеряны.
                    </p>
                </div>
            </div>
        </div>

        <template #footer>
            <div class="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    class="cursor-pointer rounded-xl border border-border px-5 py-3 text-sm text-white transition-colors hover:border-pink"
                    @click="handleCancel"
                >
                    Покинуть нельзя — остаться
                </button>

                <button
                    type="button"
                    class="cursor-pointer rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-3 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20"
                    @click="handleConfirm"
                >
                    Покинуть страницу
                </button>
            </div>
        </template>
    </BaseModal>
</template>
