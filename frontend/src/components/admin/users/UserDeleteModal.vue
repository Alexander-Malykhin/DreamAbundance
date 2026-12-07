<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed, ref, nextTick } from 'vue';
import { storeToRefs } from 'pinia';

import { useUsersStore } from '@/stores/users.js';
import { useToastStore } from '@/stores/toast.js';

import BaseModal from '@ui/BaseModal.vue';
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

const emit = defineEmits(['close', 'deleted']);

const usersStore = useUsersStore();
const toastStore = useToastStore();

const { isDeleting, isBusy, deleteError, deleteErrorStatus } = storeToRefs(usersStore);

const modal = ref(null);
const isDeleted = ref(false);

const userName = props.user.name;
const userId = props.user.id;

const isProtected = computed(() => {
    return (
        userId === props.currentUserId ||
        (props.user.isActive && props.activeCount !== null && props.activeCount <= 1)
    );
});

deleteError.value = null;
deleteErrorStatus.value = null;

const handleDelete = async () => {
    if (isBusy.value || isDeleted.value || isProtected.value) return;

    const success = await usersStore.deleteUser(userId);

    if (!success) return;

    isDeleted.value = true;

    await nextTick();

    modal.value?.close();
};

const handleCancel = () => {
    if (isDeleting.value || isDeleted.value) return;

    modal.value?.close();
};

const handleClose = () => {
    emit('close');

    if (isDeleted.value) {
        toastStore.success(`Администратор «${userName}» успешно удалён`);

        emit('deleted', userId);
    }
};
</script>

<template>
    <BaseModal
        ref="modal"
        title="Удалить администратора?"
        :disabled="isDeleting"
        @close="handleClose"
    >
        <div class="flex flex-col gap-5" :aria-busy="isDeleting">
            <div class="flex items-start gap-4">
                <div
                    class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400"
                >
                    <BaseIcon
                        name="trash"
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
                    <h3 class="font-medium text-white">Удаление учётной записи</h3>

                    <p class="text-sm leading-relaxed text-text-muted">
                        Администратор потеряет доступ к панели управления. Это действие нельзя
                        отменить.
                    </p>
                </div>
            </div>

            <div
                class="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background p-4"
            >
                <UserAvatar :name="user.name" />

                <div class="flex min-w-0 flex-col gap-1">
                    <span class="wrap-break-word text-sm font-medium text-white">
                        {{ user.name }}
                    </span>

                    <span class="wrap-break-word text-xs text-text-muted">
                        {{ user.email }}
                    </span>
                </div>
            </div>

            <p
                v-if="isProtected"
                role="alert"
                class="rounded-xl border border-yellow/20 bg-yellow/10 p-4 text-xs leading-relaxed text-yellow"
            >
                Нельзя удалить собственную учётную запись или последнего активного администратора.
            </p>

            <p
                v-if="deleteError"
                role="alert"
                class="rounded-xl border p-4 text-xs leading-relaxed"
                :class="
                    deleteErrorStatus === 409
                        ? 'border-yellow/20 bg-yellow/10 text-yellow'
                        : 'border-red-500/20 bg-red-500/10 text-red-400'
                "
            >
                {{ deleteError }}
            </p>
        </div>

        <template #footer>
            <div class="flex w-full flex-col-reverse gap-3 sm:flex-row">
                <button
                    type="button"
                    autofocus
                    :disabled="isDeleting || isDeleted"
                    class="flex-1 cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-white transition-colors hover:border-pink disabled:opacity-50"
                    @click="handleCancel"
                >
                    Отмена
                </button>

                <button
                    type="button"
                    :disabled="isBusy || isDeleted || isProtected"
                    class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    @click="handleDelete"
                >
                    <span
                        v-if="isDeleting"
                        class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    {{ isDeleting ? 'Удаление...' : 'Удалить' }}
                </button>
            </div>
        </template>
    </BaseModal>
</template>
