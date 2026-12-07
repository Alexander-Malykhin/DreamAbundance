<script setup>
import { ref, useId } from 'vue';

import eyeIcon from '@assets/admin/eye.svg';
import eyeOffIcon from '@assets/admin/eye-off.svg';

defineProps({
    label: {
        type: String,
        required: true,
    },

    placeholder: {
        type: String,
        default: '',
    },

    autocomplete: {
        type: String,
        default: 'new-password',
    },

    disabled: {
        type: Boolean,
        default: false,
    },

    error: {
        type: String,
        default: null,
    },

    required: {
        type: Boolean,
        default: true,
    },
});

const password = defineModel({
    type: String,
    default: '',
});

const emit = defineEmits(['blur']);

const id = useId();
const isVisible = ref(false);
</script>

<template>
    <div class="flex min-w-0 flex-col gap-2">
        <label :for="id" class="text-xs font-medium text-white">
            {{ label }}
        </label>

        <div class="relative">
            <input
                :id="id"
                v-model="password"
                :type="isVisible ? 'text' : 'password'"
                :placeholder="placeholder"
                :autocomplete="autocomplete"
                :disabled="disabled"
                :required="required"
                :aria-invalid="Boolean(error)"
                :aria-describedby="error ? `${id}-error` : undefined"
                class="w-full rounded-lg border bg-background py-3 pr-12 pl-4 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                :class="error ? 'border-red-500/50' : 'border-border'"
                @blur="emit('blur')"
            />

            <button
                type="button"
                :disabled="disabled"
                :aria-label="isVisible ? 'Скрыть пароль' : 'Показать пароль'"
                :aria-pressed="isVisible"
                class="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/5 disabled:opacity-40"
                @click="isVisible = !isVisible"
            >
                <img
                    :src="isVisible ? eyeOffIcon : eyeIcon"
                    alt=""
                    width="20"
                    height="20"
                    class="size-5"
                />
            </button>
        </div>

        <p v-if="error" :id="`${id}-error`" role="alert" class="text-xs text-red-400">
            {{ error }}
        </p>
    </div>
</template>
