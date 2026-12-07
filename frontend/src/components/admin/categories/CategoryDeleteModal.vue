<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, nextTick } from 'vue';
import { storeToRefs } from 'pinia';

import { useCategoriesStore } from '@/stores/categories.js';
import { useToastStore } from '@/stores/toast.js';

import BaseModal from '@ui/BaseModal.vue';

const props = defineProps({
    category: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['close']);

const categoriesStore = useCategoriesStore();
const toastStore = useToastStore();

const { isDeleting, isBusy, deleteError, deleteErrorStatus } = storeToRefs(categoriesStore);

const modal = ref(null);
const isDeleted = ref(false);

const categoryName = props.category.name;

deleteError.value = null;
deleteErrorStatus.value = null;

const handleDelete = async () => {
    if (isBusy.value || isDeleted.value) return;

    const success = await categoriesStore.deleteCategory(props.category.id);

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
        toastStore.success(`Категория «${categoryName}» успешно удалена`);
    }
};
</script>

<template>
    <BaseModal ref="modal" title="Удалить категорию?" :disabled="isDeleting" @close="handleClose">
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
                    <h3 class="wrap-break-word font-semibold text-white">
                        {{ categoryName }}
                    </h3>

                    <p class="text-sm leading-relaxed text-text-muted">
                        Вы собираетесь удалить эту категорию. Данное действие нельзя отменить.
                    </p>
                </div>
            </div>

            <div
                v-if="deleteErrorStatus !== 409"
                class="rounded-xl border border-yellow/20 bg-yellow/5 p-4 text-xs leading-relaxed text-yellow"
            >
                Категорию с товарами нельзя удалить. Сначала перенесите товары в другой раздел.
            </div>

            <p
                v-if="deleteError"
                role="alert"
                class="rounded-lg border p-3 text-sm leading-relaxed"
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
                    class="flex-1 cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-text-muted transition-colors hover:border-pink hover:text-white disabled:opacity-50"
                    @click="handleCancel"
                >
                    Отмена
                </button>

                <button
                    type="button"
                    :disabled="isBusy || isDeleted"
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
