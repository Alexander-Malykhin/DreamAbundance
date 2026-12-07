<script setup>
import { computed } from 'vue';
import BaseSelect from '@ui/BaseSelect.vue';
import ProductIngredients from './ProductIngredients.vue';

const product = defineModel({
    type: Object,
    required: true,
});

const props = defineProps({
    categories: {
        type: Array,
        default: () => [],
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const categoryOptions = computed(() => {
    return props.categories.map((category) => ({
        label: category.name,
        value: category.id,
    }));
});

const updateField = (field, value) => {
    product.value = {
        ...product.value,
        [field]: value,
    };
};
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
    >
        <h2 class="text-lg font-semibold text-white">Основная информация</h2>

        <div class="flex flex-col gap-2">
            <label for="product-name" class="text-sm font-medium text-white">
                Название товара <span class="text-pink">*</span>
            </label>

            <input
                id="product-name"
                :value="product.name"
                type="text"
                maxlength="255"
                required
                :disabled="disabled"
                placeholder="Например, клубничный бабл ти"
                class="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                @input="updateField('name', $event.target.value)"
            />
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div class="min-w-0 sm:col-span-2">
                <BaseSelect
                    label="Категория *"
                    placeholder="Выберите категорию"
                    :model-value="product.categoryId"
                    :options="categoryOptions"
                    :disabled="disabled"
                    @update:model-value="updateField('categoryId', $event)"
                />
            </div>

            <div class="flex min-w-0 flex-col gap-2">
                <label for="product-price" class="text-xs font-medium text-white">
                    Цена, ₽ <span class="text-pink">*</span>
                </label>

                <input
                    id="product-price"
                    :value="product.price"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    required
                    :disabled="disabled"
                    placeholder="0.00"
                    class="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-white outline-none transition-colors focus:border-pink disabled:opacity-50"
                    @input="updateField('price', $event.target.value)"
                />
            </div>
        </div>

        <div class="flex flex-col gap-2">
            <label for="product-description" class="text-sm font-medium text-white">
                Описание
            </label>

            <textarea
                id="product-description"
                :value="product.description"
                maxlength="5000"
                rows="5"
                :disabled="disabled"
                placeholder="Расскажите о вкусе и особенностях товара"
                class="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm leading-relaxed text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                @input="updateField('description', $event.target.value)"
            />

            <span class="text-xs text-text-muted">
                {{ product.description?.length ?? 0 }}/5000 символов
            </span>
        </div>

        <ProductIngredients
            :model-value="product.ingredients"
            :disabled="disabled"
            @update:model-value="updateField('ingredients', $event)"
        />
    </section>
</template>
