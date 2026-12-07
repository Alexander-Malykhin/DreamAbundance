<script setup>
import { ref, computed, watch } from 'vue';
import { storeToRefs } from 'pinia';

import { useCategoriesStore } from '@/stores/categories.js';
import { useToastStore } from '@/stores/toast.js';

import BaseText from '@ui/BaseText.vue';

const categoriesStore = useCategoriesStore();
const toastStore = useToastStore();

const { isCreating, isBusy, formError, createErrorStatus } = storeToRefs(categoriesStore);

const name = ref('');

const canCreate = computed(() => {
    return !isBusy.value && name.value.trim().length > 0 && name.value.trim().length <= 255;
});

watch(name, () => {
    formError.value = null;
    createErrorStatus.value = null;
});

const handleSubmit = async () => {
    if (!canCreate.value) return;

    const categoryName = name.value.trim();

    const success = await categoriesStore.createCategory(categoryName);

    if (success) {
        name.value = '';

        toastStore.success(`Категория «${categoryName}» успешно создана`);

        return;
    }

    const message = formError.value || 'Не удалось создать категорию';

    if (createErrorStatus.value === 409) {
        toastStore.warning(message);
    } else {
        toastStore.error(message);
    }
};
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
        <h2 class="text-lg font-semibold text-white">Новая категория</h2>

        <BaseText size="small" class="hidden xl:block">
            Создайте раздел для напитков или десертов.
        </BaseText>

        <form class="flex flex-col gap-4" :aria-busy="isCreating" @submit.prevent="handleSubmit">
            <div class="flex flex-col gap-2">
                <label for="category-name" class="text-sm font-medium text-white">
                    Название <span class="text-pink">*</span>
                </label>

                <input
                    id="category-name"
                    v-model="name"
                    type="text"
                    name="name"
                    placeholder="Например, авторский чай"
                    maxlength="255"
                    autocomplete="off"
                    required
                    :disabled="isBusy"
                    :aria-invalid="Boolean(formError)"
                    :aria-describedby="formError ? 'category-form-error' : undefined"
                    class="w-full rounded-lg border bg-background px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-muted focus:border-pink disabled:opacity-50"
                    :class="formError ? 'border-red-500/50' : 'border-border'"
                />

                <div class="flex justify-end">
                    <span class="text-xs text-text-muted"> {{ name.length }}/255 </span>
                </div>
            </div>

            <p
                v-if="formError"
                id="category-form-error"
                role="alert"
                class="rounded-lg border p-3 text-xs"
                :class="
                    createErrorStatus === 409
                        ? 'border-yellow/20 bg-yellow/10 text-yellow'
                        : 'border-red-500/20 bg-red-500/10 text-red-400'
                "
            >
                {{ formError }}
            </p>

            <button
                type="submit"
                :disabled="!canCreate"
                class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <span
                    v-if="isCreating"
                    class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                />

                {{ isCreating ? 'Создаём категорию...' : 'Создать категорию' }}
            </button>
        </form>
    </section>
</template>
