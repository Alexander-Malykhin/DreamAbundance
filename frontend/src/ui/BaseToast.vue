<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed } from 'vue';

const props = defineProps({
    notification: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['close']);

const variants = {
    success: {
        symbol: 'check-circle',
        title: 'Успешно',
        border: 'border-mint/30',
        icon: 'bg-mint/10 text-mint',
        titleColor: 'text-mint',
    },
    error: {
        symbol: 'x-circle',
        title: 'Ошибка',
        border: 'border-red-400/30',
        icon: 'bg-red-400/10 text-red-400',
        titleColor: 'text-red-400',
    },
    warning: {
        symbol: 'warning',
        title: 'Внимание',
        border: 'border-yellow-300/30',
        icon: 'bg-yellow-300/10 text-yellow-300',
        titleColor: 'text-yellow-300',
    },
    info: {
        symbol: 'info',
        title: 'Информация',
        border: 'border-pink/30',
        icon: 'bg-pink/10 text-pink',
        titleColor: 'text-pink',
    },
};

const variant = computed(() => {
    return variants[props.notification.type] ?? variants.info;
});
</script>

<template>
    <article
        class="pointer-events-auto flex w-full items-start gap-4 rounded-2xl border bg-surface p-4 shadow-2xl"
        :class="variant.border"
        :role="notification.type === 'error' ? 'alert' : 'status'"
    >
        <div
            class="flex size-10 shrink-0 items-center justify-center rounded-xl"
            :class="variant.icon"
        >
            <BaseIcon
                :name="variant.symbol"
                class="size-5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            />
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="text-sm font-semibold" :class="variant.titleColor">
                {{ variant.title }}
            </span>

            <p class="wrap-break-word text-sm leading-relaxed text-white">
                {{ notification.message }}
            </p>
        </div>

        <button
            type="button"
            aria-label="Закрыть уведомление"
            class="shrink-0 cursor-pointer rounded-lg p-1 text-text-muted transition-colors hover:bg-white/5 hover:text-pink"
            @click="emit('close')"
        >
            <BaseIcon
                name="close"
                class="size-4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true"
            />
        </button>
    </article>
</template>
