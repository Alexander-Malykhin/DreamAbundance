<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
    title: {
        type: String,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['close']);

const dialog = ref(null);
const isVisible = ref(false);
const isClosing = ref(false);

let closeTimer;
let animationFrame;
let secondAnimationFrame;

onMounted(() => {
    dialog.value.showModal();

    animationFrame = requestAnimationFrame(() => {
        secondAnimationFrame = requestAnimationFrame(() => {
            if (!isClosing.value) {
                isVisible.value = true;
            }
        });
    });
});

const finishClose = () => {
    clearTimeout(closeTimer);

    if (dialog.value?.open) {
        dialog.value.close();
        emit('close');
    }
};

const close = () => {
    if (props.disabled || isClosing.value) return;

    isClosing.value = true;
    isVisible.value = false;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finishClose();
        return;
    }

    closeTimer = setTimeout(finishClose, 350);
};

const handleTransitionEnd = (event) => {
    if (isClosing.value && event.target === dialog.value && event.propertyName === 'opacity') {
        finishClose();
    }
};

onBeforeUnmount(() => {
    clearTimeout(closeTimer);

    cancelAnimationFrame(animationFrame);
    cancelAnimationFrame(secondAnimationFrame);
});

defineExpose({ close });
</script>

<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            :aria-label="title"
            :inert="isClosing"
            class="fixed inset-0 m-auto max-h-dvh w-11/12 max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-white shadow-2xl transition-[scale,translate,opacity] duration-300 ease-in-out backdrop:bg-black/60 backdrop:backdrop-blur-sm motion-reduce:transition-none"
            :class="
                isVisible
                    ? 'translate-y-0 scale-100 opacity-100'
                    : 'translate-y-4 scale-95 opacity-0'
            "
            @cancel.prevent="close"
            @click.self="close"
            @transitionend="handleTransitionEnd"
        >
            <div class="flex flex-col gap-6 p-5 sm:p-8">
                <header class="flex items-center justify-between gap-4">
                    <h2 class="text-xl font-semibold text-white">
                        {{ title }}
                    </h2>

                    <button
                        type="button"
                        aria-label="Закрыть окно"
                        :disabled="disabled"
                        class="shrink-0 cursor-pointer rounded-lg p-2 text-text-muted transition-colors hover:bg-white/5 hover:text-pink disabled:cursor-not-allowed disabled:opacity-50"
                        @click="close"
                    >
                        <BaseIcon
                            name="close"
                            class="size-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            aria-hidden="true"
                        />
                    </button>
                </header>

                <slot />

                <footer v-if="$slots.footer">
                    <slot name="footer" />
                </footer>
            </div>
        </dialog>
    </Teleport>
</template>
