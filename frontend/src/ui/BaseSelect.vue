<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';

const props = defineProps({
    modelValue: {
        type: [String, Number, Boolean],
        default: null,
    },

    options: {
        type: Array,
        default: () => [],
    },

    placeholder: {
        type: String,
        default: 'Выберите значение',
    },

    label: {
        type: String,
        default: '',
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['update:modelValue']);

const container = ref(null);
const trigger = ref(null);
const isOpen = ref(false);
const activeIndex = ref(-1);

const selectedOption = computed(() => {
    return props.options.find((option) => option.value === props.modelValue);
});

const close = () => {
    isOpen.value = false;
    activeIndex.value = -1;
};

const toggle = () => {
    if (props.disabled) return;

    if (isOpen.value) {
        close();
        return;
    }

    isOpen.value = true;

    const index = props.options.findIndex((option) => option.value === props.modelValue);

    activeIndex.value = index >= 0 ? index : 0;
};

const selectOption = (option) => {
    if (!option || props.disabled) return;

    emit('update:modelValue', option.value);

    close();
    trigger.value?.focus();
};

const handleOutsideClick = (event) => {
    if (!container.value?.contains(event.target)) {
        close();
    }
};

const handleKeydown = async (event) => {
    if (props.disabled) return;

    if (event.key === 'Escape') {
        if (isOpen.value) {
            event.preventDefault();
            event.stopPropagation();
            close();
        }

        return;
    }

    if (event.key === 'Tab') {
        close();
        return;
    }

    if (!props.options.length) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();

        if (!isOpen.value) {
            toggle();
        } else {
            const direction = event.key === 'ArrowDown' ? 1 : -1;

            activeIndex.value =
                (activeIndex.value + direction + props.options.length) % props.options.length;
        }

        await nextTick();

        container.value
            ?.querySelector('[data-active="true"]')
            ?.scrollIntoView({ block: 'nearest' });
    }

    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();

        if (!isOpen.value) {
            toggle();
        } else {
            selectOption(props.options[activeIndex.value]);
        }
    }
};

onMounted(() => {
    document.addEventListener('pointerdown', handleOutsideClick);
});

onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', handleOutsideClick);
});
</script>

<template>
    <div ref="container" class="relative flex min-w-0 flex-col gap-2">
        <span v-if="label" class="text-xs font-medium text-white">
            {{ label }}
        </span>

        <button
            ref="trigger"
            type="button"
            :disabled="disabled"
            :aria-label="`${label || placeholder}: ${selectedOption?.label ?? placeholder}`"
            :aria-expanded="isOpen"
            class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border bg-surface px-4 py-3 text-left text-sm text-white outline-none transition-colors duration-200 hover:border-pink/50 focus-visible:border-pink disabled:cursor-not-allowed disabled:opacity-50"
            :class="isOpen ? 'border-pink' : 'border-border'"
            @click="toggle"
            @keydown="handleKeydown"
        >
            <span class="truncate">
                {{ selectedOption?.label ?? placeholder }}
            </span>

            <BaseIcon
                name="chevron-down"
                class="size-4 shrink-0 text-text-muted transition-transform duration-200 motion-reduce:transition-none"
                :class="{ 'rotate-180 text-pink': isOpen }"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            />
        </button>

        <Transition
            enter-active-class="transition duration-200 ease-out motion-reduce:transition-none"
            leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
            enter-from-class="-translate-y-2 opacity-0"
            enter-to-class="translate-y-0 opacity-100"
            leave-from-class="translate-y-0 opacity-100"
            leave-to-class="-translate-y-2 opacity-0"
        >
            <div
                v-if="isOpen"
                class="absolute top-full right-0 left-0 z-30 mt-2 max-h-64 overflow-y-auto rounded-xl border border-border bg-surface p-2 shadow-2xl"
            >
                <button
                    v-for="(option, index) in options"
                    :key="index"
                    type="button"
                    tabindex="-1"
                    :data-active="activeIndex === index"
                    :aria-pressed="modelValue === option.value"
                    class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-sm transition-colors"
                    :class="
                        modelValue === option.value
                            ? 'bg-pink/15 text-pink'
                            : activeIndex === index
                              ? 'bg-white/5 text-white'
                              : 'text-text-muted hover:bg-pink/10 hover:text-pink'
                    "
                    @mouseenter="activeIndex = index"
                    @pointerdown.prevent
                    @click="selectOption(option)"
                >
                    <span class="truncate">
                        {{ option.label }}
                    </span>

                    <BaseIcon
                        v-if="modelValue === option.value"
                        name="check"
                        class="size-4 shrink-0 text-pink"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />
                </button>

                <p v-if="!options.length" class="p-3 text-sm text-text-muted">
                    Нет доступных вариантов
                </p>
            </div>
        </Transition>
    </div>
</template>
