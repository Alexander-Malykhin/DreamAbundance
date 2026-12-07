<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, computed, useId } from 'vue';

import BaseSwitch from '@ui/BaseSwitch.vue';

import { validateUser, USER_LIMITS } from '@/utils/userForm.js';

const props = defineProps({
    disabled: {
        type: Boolean,
        default: false,
    },

    isEdit: {
        type: Boolean,
        default: false,
    },

    lockStatus: {
        type: Boolean,
        default: false,
    },
});

const user = defineModel({
    type: Object,
    required: true,
});

const fieldId = useId();

const isPasswordVisible = ref(false);

const touched = ref({
    name: false,
    email: false,
    password: false,
});

const errors = computed(() => {
    return validateUser(user.value, {
        isEdit: props.isEdit,
    });
});

const getFieldError = (field) => {
    return touched.value[field] ? errors.value[field] : null;
};
</script>

<template>
    <div class="flex min-w-0 flex-col gap-5">
        <div class="flex flex-col gap-2">
            <label :for="`${fieldId}-name`" class="text-xs font-medium text-white">
                Имя <span class="text-pink">*</span>
            </label>

            <input
                :id="`${fieldId}-name`"
                v-model="user.name"
                type="text"
                autocomplete="name"
                placeholder="Имя администратора"
                :maxlength="USER_LIMITS.NAME_MAX_LENGTH"
                :disabled="disabled"
                :aria-invalid="Boolean(getFieldError('name'))"
                required
                class="w-full rounded-lg border bg-background px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                :class="getFieldError('name') ? 'border-red-400' : 'border-border'"
                @blur="touched.name = true"
            />

            <p v-if="getFieldError('name')" role="alert" class="text-xs text-red-400">
                {{ getFieldError('name') }}
            </p>
        </div>

        <div class="flex flex-col gap-2">
            <label :for="`${fieldId}-email`" class="text-xs font-medium text-white">
                Email <span class="text-pink">*</span>
            </label>

            <input
                :id="`${fieldId}-email`"
                v-model="user.email"
                type="email"
                autocomplete="email"
                placeholder="admin@example.com"
                :maxlength="USER_LIMITS.EMAIL_MAX_LENGTH"
                :disabled="disabled"
                :aria-invalid="Boolean(getFieldError('email'))"
                required
                class="w-full rounded-lg border bg-background px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                :class="getFieldError('email') ? 'border-red-400' : 'border-border'"
                @blur="touched.email = true"
            />

            <p v-if="getFieldError('email')" role="alert" class="text-xs text-red-400">
                {{ getFieldError('email') }}
            </p>
        </div>

        <div class="flex flex-col gap-2">
            <label :for="`${fieldId}-password`" class="text-xs font-medium text-white">
                {{ isEdit ? 'Новый пароль' : 'Пароль' }}

                <span v-if="!isEdit" class="text-pink">*</span>
            </label>

            <div class="relative">
                <input
                    :id="`${fieldId}-password`"
                    v-model="user.password"
                    :type="isPasswordVisible ? 'text' : 'password'"
                    autocomplete="new-password"
                    :placeholder="
                        isEdit ? 'Оставьте пустым, чтобы не менять' : 'Не менее 12 символов'
                    "
                    :required="!isEdit"
                    :disabled="disabled"
                    :aria-invalid="Boolean(getFieldError('password'))"
                    class="w-full rounded-lg border bg-background py-3 pr-12 pl-4 text-sm text-white outline-none transition-colors placeholder:text-text-muted focus:border-pink disabled:opacity-50"
                    :class="getFieldError('password') ? 'border-red-400' : 'border-border'"
                    @blur="touched.password = true"
                />

                <button
                    type="button"
                    :aria-label="isPasswordVisible ? 'Скрыть пароль' : 'Показать пароль'"
                    :aria-pressed="isPasswordVisible"
                    :disabled="disabled"
                    class="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center text-text-muted transition-colors hover:text-pink"
                    @click="isPasswordVisible = !isPasswordVisible"
                >
                    <BaseIcon
                        :name="isPasswordVisible ? 'eye-user-off' : 'eye-user'"
                        class="size-5"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />
                </button>
            </div>

            <p v-if="getFieldError('password')" role="alert" class="text-xs text-red-400">
                {{ getFieldError('password') }}
            </p>
        </div>

        <div class="flex flex-col gap-3 pt-2">
            <div class="flex items-center justify-between gap-4">
                <span class="text-sm font-medium text-white"> Доступ активен </span>

                <BaseSwitch
                    v-model="user.isActive"
                    :disabled="disabled || lockStatus"
                    aria-label="Доступ администратора"
                />
            </div>

            <p class="text-xs leading-relaxed text-text-muted">
                {{
                    lockStatus
                        ? 'Доступ этой учётной записи защищён.'
                        : 'Администратор сможет управлять всем каталогом.'
                }}
            </p>
        </div>
    </div>
</template>
