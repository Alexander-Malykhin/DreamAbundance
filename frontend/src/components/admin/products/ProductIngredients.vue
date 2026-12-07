<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, computed, nextTick } from 'vue';

const props = defineProps({
    modelValue: {
        type: Array,
        default: () => [],
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['update:modelValue']);

const ingredientsInput = ref('');
const isAdding = ref(false);
const input = ref(null);
const error = ref(null);

const remaining = computed(() => {
    return Math.max(0, 50 - props.modelValue.length);
});

const newIngredients = computed(() => {
    const existing = new Set(props.modelValue.map((item) => item.trim().toLowerCase()));

    return ingredientsInput.value
        .split(/[,;\n]+/)
        .map((item) => item.trim())
        .filter((item) => {
            const key = item.toLowerCase();

            if (!item || existing.has(key)) return false;

            existing.add(key);

            return true;
        });
});

const openInput = async () => {
    if (props.disabled || remaining.value === 0) return;

    isAdding.value = true;
    error.value = null;

    await nextTick();

    input.value?.focus();
};

const addIngredients = () => {
    if (props.disabled) return;

    error.value = null;

    if (!newIngredients.value.length) {
        error.value = 'Нет новых ингредиентов для добавления';
        return;
    }

    if (newIngredients.value.length > remaining.value) {
        error.value = `Можно добавить ещё не более ${remaining.value} ингредиентов`;
        return;
    }

    if (newIngredients.value.some((item) => item.length > 255)) {
        error.value = 'Название ингредиента не должно превышать 255 символов';
        return;
    }

    emit('update:modelValue', [...props.modelValue, ...newIngredients.value]);

    ingredientsInput.value = '';
    isAdding.value = false;
};

const removeIngredient = (index) => {
    if (props.disabled) return;

    emit(
        'update:modelValue',
        props.modelValue.filter((_, itemIndex) => itemIndex !== index),
    );
};

const cancelAdding = () => {
    ingredientsInput.value = '';
    error.value = null;
    isAdding.value = false;
};
</script>

<template>
    <div class="flex flex-col gap-3">
        <span class="text-sm font-medium text-white"> Состав </span>

        <div class="flex flex-wrap items-center gap-2">
            <span
                v-for="(item, index) in modelValue"
                :key="index"
                class="inline-flex max-w-full items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-text-muted"
            >
                <span class="min-w-0 wrap-break-word">
                    {{ item }}
                </span>

                <button
                    type="button"
                    :aria-label="`Удалить ингредиент ${item}`"
                    :disabled="disabled"
                    class="shrink-0 cursor-pointer transition-colors hover:text-pink disabled:opacity-50"
                    @click="removeIngredient(index)"
                >
                    <BaseIcon
                        name="close"
                        class="size-3"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        aria-hidden="true"
                    />
                </button>
            </span>

            <button
                v-if="!isAdding && remaining > 0"
                type="button"
                :disabled="disabled"
                aria-label="Добавить ингредиенты"
                class="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs text-white transition-colors hover:border-pink hover:text-pink disabled:opacity-50"
                @click="openInput"
            >
                <BaseIcon
                    name="plus"
                    class="size-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    aria-hidden="true"
                />

                <span v-if="!modelValue.length"> Добавить ингредиенты </span>
            </button>
        </div>

        <Transition
            enter-active-class="transition duration-200 ease-out motion-reduce:transition-none"
            leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
            enter-from-class="-translate-y-2 opacity-0"
            leave-to-class="-translate-y-2 opacity-0"
        >
            <div
                v-if="isAdding"
                class="flex flex-col gap-3 rounded-xl border border-border bg-background p-4"
            >
                <div class="flex items-center justify-between gap-3">
                    <label for="ingredients-input" class="text-sm font-medium text-white">
                        Добавить ингредиенты
                    </label>

                    <span class="text-xs text-text-muted"> Доступно: {{ remaining }} </span>
                </div>

                <textarea
                    id="ingredients-input"
                    ref="input"
                    v-model="ingredientsInput"
                    rows="4"
                    :disabled="disabled"
                    placeholder="Молоко, клубника, тапиока..."
                    class="w-full resize-y rounded-lg border border-border bg-surface px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                    @input="error = null"
                    @keydown.ctrl.enter.prevent="addIngredients"
                    @keydown.esc.prevent.stop="cancelAdding"
                />

                <p class="text-xs leading-relaxed text-text-muted">
                    Разделяйте ингредиенты запятыми, точками с запятой или переносами строк.
                </p>

                <div v-if="newIngredients.length" class="flex flex-col gap-2">
                    <span class="text-xs text-text-muted">
                        Будет добавлено: {{ newIngredients.length }}
                    </span>

                    <div class="flex flex-wrap gap-2">
                        <span
                            v-for="ingredient in newIngredients"
                            :key="ingredient"
                            class="max-w-full wrap-break-word rounded-lg border border-mint/20 bg-mint/10 px-3 py-2 text-xs text-mint"
                        >
                            {{ ingredient }}
                        </span>
                    </div>
                </div>

                <p v-if="error" role="alert" class="text-xs text-red-400">
                    {{ error }}
                </p>

                <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        class="cursor-pointer rounded-lg border border-border px-4 py-3 text-sm text-text-muted transition-colors hover:border-pink hover:text-white"
                        @click="cancelAdding"
                    >
                        Отмена
                    </button>

                    <button
                        type="button"
                        :disabled="disabled || !newIngredients.length"
                        class="cursor-pointer rounded-lg bg-pink px-4 py-3 text-sm font-medium text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                        @click="addIngredients"
                    >
                        Добавить ({{ newIngredients.length }})
                    </button>
                </div>
            </div>
        </Transition>

        <p class="text-xs leading-relaxed text-text-muted">
            До 50 ингредиентов. Порядок сохраняется в меню.
            {{ modelValue.length }}/50
        </p>
    </div>
</template>
