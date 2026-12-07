<script setup>
import { ref, computed, watch, nextTick } from 'vue';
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

const { isUpdating, isBusy, updateError, updateErrorStatus } = storeToRefs(categoriesStore);

const modal = ref(null);
const name = ref(props.category.name);
const savedName = ref(null);

const originalName = computed(() => props.category.name);

const hasChanges = computed(() => {
    return name.value.trim() !== originalName.value;
});

const canSave = computed(() => {
    return (
        !isBusy.value &&
        savedName.value === null &&
        hasChanges.value &&
        name.value.trim().length > 0 &&
        name.value.trim().length <= 255
    );
});

updateError.value = null;
updateErrorStatus.value = null;

watch(name, () => {
    updateError.value = null;
    updateErrorStatus.value = null;
});

const handleSubmit = async () => {
    if (!canSave.value) return;

    const categoryName = name.value.trim();

    const success = await categoriesStore.updateCategory(props.category.id, categoryName);

    if (!success) return;

    savedName.value = categoryName;

    await nextTick();

    modal.value?.close();
};

const handleCancel = () => {
    if (isUpdating.value || savedName.value !== null) return;

    modal.value?.close();
};

const handleClose = () => {
    emit('close');

    if (savedName.value !== null) {
        toastStore.success(`Категория «${savedName.value}» успешно обновлена`);
    }
};
</script>

<template>
    <BaseModal
        ref="modal"
        title="Редактирование категории"
        :disabled="isUpdating"
        @close="handleClose"
    >
        <form
            id="edit-category-form"
            class="flex flex-col gap-5"
            :aria-busy="isUpdating"
            @submit.prevent="handleSubmit"
        >
            <span class="text-xs text-text-muted"> ID {{ category.id }} </span>

            <div class="flex flex-col gap-2">
                <label for="edit-category-name" class="text-sm font-medium text-white">
                    Название <span class="text-pink">*</span>
                </label>

                <input
                    id="edit-category-name"
                    v-model="name"
                    type="text"
                    maxlength="255"
                    autocomplete="off"
                    required
                    autofocus
                    :disabled="isBusy || savedName !== null"
                    :aria-invalid="Boolean(updateError)"
                    :aria-describedby="updateError ? 'category-update-error' : undefined"
                    class="w-full rounded-lg border bg-background px-4 py-3 text-sm text-white outline-none transition-colors focus:border-pink disabled:opacity-50"
                    :class="updateError ? 'border-red-500/50' : 'border-border'"
                />

                <div class="flex justify-end">
                    <span class="text-xs text-text-muted"> {{ name.length }}/255 </span>
                </div>
            </div>

            <p
                v-if="updateError"
                id="category-update-error"
                role="alert"
                class="rounded-lg border p-3 text-sm"
                :class="
                    updateErrorStatus === 409
                        ? 'border-yellow/20 bg-yellow/10 text-yellow'
                        : 'border-red-500/20 bg-red-500/10 text-red-400'
                "
            >
                {{ updateError }}
            </p>
        </form>

        <template #footer>
            <div class="flex w-full flex-col-reverse gap-3 sm:flex-row">
                <button
                    type="button"
                    :disabled="isUpdating || savedName !== null"
                    class="flex-1 cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-text-muted transition-colors hover:border-pink hover:text-white disabled:opacity-50"
                    @click="handleCancel"
                >
                    Отмена
                </button>

                <button
                    type="submit"
                    form="edit-category-form"
                    :disabled="!canSave"
                    class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-4 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span
                        v-if="isUpdating"
                        class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    {{ isUpdating ? 'Сохранение...' : 'Сохранить' }}
                </button>
            </div>
        </template>
    </BaseModal>
</template>
