<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, computed, watch, onMounted } from 'vue';
import { storeToRefs } from 'pinia';

import { useUsersStore } from '@/stores/users.js';
import { useToastStore } from '@/stores/toast.js';

import { isValidUser, prepareUserPayload } from '@/utils/userForm.js';

import UserForm from './UserForm.vue';
import UserAvatar from './UserAvatar.vue';

const props = defineProps({
    user: {
        type: Object,
        required: true,
    },

    currentUserId: {
        type: Number,
        default: null,
    },

    activeCount: {
        type: Number,
        default: null,
    },
});

const emit = defineEmits(['close', 'updated', 'delete']);

const usersStore = useUsersStore();
const toastStore = useToastStore();

const { isUpdating, isBusy, updateError, updateErrorStatus } = storeToRefs(usersStore);

const dialog = ref(null);

const createForm = () => ({
    name: props.user.name,
    email: props.user.email,
    password: '',
    isActive: props.user.isActive,
});

const form = ref(createForm());
const originalForm = ref(createForm());

const isSaved = ref(false);
const isConfirmingClose = ref(false);

const isCurrentUser = computed(() => {
    return props.user.id === props.currentUserId;
});

const isLastActiveUser = computed(() => {
    return props.user.isActive && props.activeCount !== null && props.activeCount <= 1;
});

const isProtected = computed(() => {
    return isCurrentUser.value || isLastActiveUser.value;
});

const hasChanges = computed(() => {
    return JSON.stringify(form.value) !== JSON.stringify(originalForm.value);
});

const canSave = computed(() => {
    return (
        !isBusy.value &&
        !isSaved.value &&
        !isConfirmingClose.value &&
        hasChanges.value &&
        isValidUser(form.value, { isEdit: true })
    );
});

const closeDialog = () => {
    form.value.password = '';

    dialog.value?.close();

    emit('close');
};

const handleClose = () => {
    if (isUpdating.value || isSaved.value) return;

    if (hasChanges.value) {
        isConfirmingClose.value = true;

        return;
    }

    closeDialog();
};

const handleSubmit = async () => {
    if (!canSave.value) return;

    const payload = prepareUserPayload(form.value, {
        isEdit: true,
    });

    if (isProtected.value) {
        delete payload.isActive;
    }

    const updatedUser = await usersStore.updateUser(props.user.id, payload);

    if (!updatedUser) return;

    isSaved.value = true;

    closeDialog();

    toastStore.success(`Администратор «${updatedUser.name}» успешно обновлён`);

    emit('updated', updatedUser);
};

const handleDelete = () => {
    if (isBusy.value || isProtected.value || hasChanges.value) {
        return;
    }

    const user = props.user;

    closeDialog();

    emit('delete', user);
};

watch(
    form,
    () => {
        updateError.value = null;
        updateErrorStatus.value = null;
    },
    { deep: true },
);

onMounted(() => {
    updateError.value = null;
    updateErrorStatus.value = null;

    dialog.value?.showModal();
});
</script>

<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-labelledby="edit-user-title"
            class="fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto border-0 bg-background text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-11/12 sm:max-w-lg sm:rounded-2xl sm:border sm:border-border sm:bg-surface"
            @cancel.prevent="handleClose"
            @click.self="handleClose"
        >
            <form
                class="flex min-h-full flex-col gap-6 p-5 sm:min-h-0 sm:p-8"
                :aria-busy="isUpdating"
                @submit.prevent="handleSubmit"
            >
                <div class="flex items-start justify-between gap-4">
                    <div class="flex min-w-0 flex-col gap-2">
                        <h2
                            id="edit-user-title"
                            class="text-xl font-semibold text-white sm:text-2xl"
                        >
                            Редактирование администратора
                        </h2>

                        <p class="text-xs text-text-muted">Управление учётной записью</p>
                    </div>

                    <button
                        type="button"
                        :disabled="isUpdating"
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

                <div
                    class="flex min-w-0 items-center gap-4 rounded-xl border border-border bg-background p-4"
                >
                    <UserAvatar :name="user.name" class="size-14" />

                    <div class="flex min-w-0 flex-1 flex-col gap-1">
                        <span class="wrap-break-word font-medium text-white">
                            {{ user.name }}
                        </span>

                        <span class="wrap-break-word text-xs text-text-muted">
                            {{ user.email }}
                        </span>

                        <span class="text-xs text-text-muted"> ID {{ user.id }} </span>
                    </div>

                    <span
                        v-if="isCurrentUser"
                        class="shrink-0 rounded-full bg-mint/10 px-3 py-1 text-xs text-mint"
                    >
                        Это вы
                    </span>
                </div>

                <UserForm
                    v-model="form"
                    :is-edit="true"
                    :lock-status="isProtected"
                    :disabled="isUpdating || isConfirmingClose"
                />

                <div
                    v-if="isProtected"
                    class="flex items-start gap-3 rounded-xl border border-pink/10 bg-pink/10 p-4"
                >
                    <BaseIcon
                        name="shield-check"
                        class="size-5 shrink-0 text-pink"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />

                    <div class="flex min-w-0 flex-col gap-2">
                        <span class="text-xs font-medium text-pink"> Учётная запись защищена </span>

                        <p class="text-xs leading-relaxed text-text-muted">
                            {{
                                isCurrentUser
                                    ? 'Нельзя отключить или удалить собственную учётную запись.'
                                    : 'Нельзя отключить или удалить последнего активного администратора.'
                            }}
                        </p>
                    </div>
                </div>

                <p
                    v-if="updateError"
                    role="alert"
                    class="rounded-xl border p-4 text-xs leading-relaxed"
                    :class="
                        updateErrorStatus === 409
                            ? 'border-yellow/20 bg-yellow/10 text-yellow'
                            : 'border-red-500/20 bg-red-500/10 text-red-400'
                    "
                >
                    {{ updateError }}
                </p>

                <div
                    v-if="isConfirmingClose"
                    role="alert"
                    class="flex flex-col gap-3 rounded-xl border border-yellow/20 bg-yellow/10 p-4"
                >
                    <p class="text-sm font-medium text-yellow">Отменить редактирование?</p>

                    <p class="text-xs text-text-muted">Несохранённые изменения будут потеряны.</p>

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
                        :disabled="!canSave"
                        class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-4 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
                    >
                        <span
                            v-if="isUpdating"
                            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />

                        {{ isUpdating ? 'Сохранение...' : 'Сохранить изменения' }}
                    </button>

                    <button
                        type="button"
                        :disabled="isUpdating"
                        class="w-full cursor-pointer rounded-lg border border-border bg-surface px-4 py-3 text-sm text-white transition-colors hover:border-pink disabled:opacity-50 sm:w-auto"
                        @click="handleClose"
                    >
                        Отмена
                    </button>
                </div>

                <div v-if="!isProtected" class="flex flex-col gap-3 border-t border-border pt-5">
                    <button
                        type="button"
                        :disabled="isBusy || hasChanges || isConfirmingClose"
                        class="w-full cursor-pointer rounded-lg border border-red-500/10 bg-red-500/5 px-4 py-3 text-sm text-red-400 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                        @click="handleDelete"
                    >
                        Удалить администратора
                    </button>

                    <p v-if="hasChanges" class="text-center text-xs text-text-muted">
                        Сначала сохраните или отмените изменения.
                    </p>
                </div>
            </form>
        </dialog>
    </Teleport>
</template>
