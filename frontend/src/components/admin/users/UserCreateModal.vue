<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed, ref, onMounted, watch } from 'vue';
import { storeToRefs } from 'pinia';

import { useUsersStore } from '@/stores/users.js';
import { useToastStore } from '@/stores/toast.js';

import { createEmptyUser, isValidUser, prepareUserPayload } from '@/utils/userForm.js';

import UserForm from './UserForm.vue';

const emit = defineEmits(['close', 'created']);

const usersStore = useUsersStore();
const toastStore = useToastStore();

const { isCreating, isBusy, createError, createErrorStatus } = storeToRefs(usersStore);

const dialog = ref(null);
const user = ref(createEmptyUser());

const isCreated = ref(false);
const isConfirmingClose = ref(false);

const hasChanges = computed(() => {
    return JSON.stringify(user.value) !== JSON.stringify(createEmptyUser());
});

const canCreate = computed(() => {
    return isValidUser(user.value) && !isBusy.value && !isCreated.value && !isConfirmingClose.value;
});

const closeDialog = () => {
    dialog.value?.close();
    emit('close');
};

const handleClose = () => {
    if (isCreating.value || isCreated.value) return;

    if (hasChanges.value) {
        isConfirmingClose.value = true;

        return;
    }

    closeDialog();
};

const handleSubmit = async () => {
    if (!canCreate.value) return;

    const createdUser = await usersStore.createUser(prepareUserPayload(user.value));

    if (!createdUser) return;

    isCreated.value = true;

    user.value = createEmptyUser();

    closeDialog();

    toastStore.success(`Администратор «${createdUser.name}» успешно создан`);

    emit('created', createdUser);
};

watch(
    user,
    () => {
        createError.value = null;
        createErrorStatus.value = null;
    },
    { deep: true },
);

onMounted(() => {
    createError.value = null;
    createErrorStatus.value = null;

    dialog.value?.showModal();
});
</script>

<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-labelledby="create-user-title"
            class="fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto border-0 bg-background text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-11/12 sm:max-w-lg sm:rounded-2xl sm:border sm:border-border sm:bg-surface"
            @cancel.prevent="handleClose"
            @click.self="handleClose"
        >
            <form
                class="flex min-h-full flex-col gap-6 p-5 sm:min-h-0 sm:p-8"
                :aria-busy="isCreating"
                @submit.prevent="handleSubmit"
            >
                <div class="flex items-start justify-between gap-4">
                    <div class="flex flex-col gap-2">
                        <h2
                            id="create-user-title"
                            class="text-xl font-semibold text-white sm:text-2xl"
                        >
                            Новый администратор
                        </h2>

                        <p class="hidden text-xs text-text-muted sm:block">
                            Создайте учётную запись для сотрудника.
                        </p>
                    </div>

                    <button
                        type="button"
                        :disabled="isCreating"
                        aria-label="Закрыть окно"
                        class="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/5 hover:text-pink disabled:opacity-50"
                        @click="handleClose"
                    >
                        <BaseIcon
                            name="close"
                            class="size-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            aria-hidden="true"
                        />
                    </button>
                </div>

                <UserForm v-model="user" :disabled="isCreating || isConfirmingClose" />

                <p
                    v-if="createError"
                    role="alert"
                    class="rounded-xl border p-4 text-xs leading-relaxed"
                    :class="
                        createErrorStatus === 409
                            ? 'border-yellow/20 bg-yellow/10 text-yellow'
                            : 'border-red-500/20 bg-red-500/10 text-red-400'
                    "
                >
                    {{ createError }}
                </p>

                <div
                    v-if="isConfirmingClose"
                    role="alert"
                    class="flex flex-col gap-3 rounded-xl border border-yellow/20 bg-yellow/10 p-4"
                >
                    <p class="text-sm font-medium text-yellow">Отменить создание?</p>

                    <p class="text-xs leading-relaxed text-text-muted">
                        Введённые данные не будут сохранены.
                    </p>

                    <div class="flex flex-wrap gap-3">
                        <button
                            type="button"
                            class="cursor-pointer rounded-lg border border-border px-3 py-2 text-xs text-white"
                            @click="isConfirmingClose = false"
                        >
                            Продолжить
                        </button>

                        <button
                            type="button"
                            class="cursor-pointer rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-400"
                            @click="closeDialog"
                        >
                            Закрыть форму
                        </button>
                    </div>
                </div>

                <div class="mt-auto flex flex-col gap-3 pt-5 sm:mt-0 sm:flex-row-reverse">
                    <button
                        type="submit"
                        :disabled="!canCreate"
                        class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-4 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
                    >
                        <span
                            v-if="isCreating"
                            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />

                        {{ isCreating ? 'Создаём администратора...' : 'Добавить администратора' }}
                    </button>

                    <button
                        type="button"
                        :disabled="isCreating"
                        class="w-full cursor-pointer rounded-lg border border-border bg-surface px-4 py-3 text-sm text-white transition-colors hover:border-pink disabled:opacity-50 sm:w-auto"
                        @click="handleClose"
                    >
                        Отмена
                    </button>
                </div>
            </form>
        </dialog>
    </Teleport>
</template>
