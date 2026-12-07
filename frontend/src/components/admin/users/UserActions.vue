<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
    user: {
        type: Object,
        required: true,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['edit']);

const isOpen = ref(false);
const root = ref(null);

const handleEdit = () => {
    if (props.disabled) return;

    isOpen.value = false;

    emit('edit', props.user);
};

const handleOutside = (event) => {
    if (!root.value?.contains(event.target)) {
        isOpen.value = false;
    }
};

onMounted(() => {
    document.addEventListener('pointerdown', handleOutside);
});

onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', handleOutside);
});
</script>

<template>
    <div ref="root" class="relative shrink-0">
        <button
            type="button"
            :disabled="disabled"
            :aria-label="`Редактировать ${user.name}`"
            class="hidden size-10 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-pink/10 hover:text-pink disabled:opacity-40 md:flex"
            @click="handleEdit"
        >
            <BaseIcon
                name="edit-square"
                class="size-4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            />
        </button>

        <button
            type="button"
            :disabled="disabled"
            :aria-expanded="isOpen"
            :aria-label="`Действия для ${user.name}`"
            class="flex size-10 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-white/5 hover:text-pink disabled:opacity-40 md:hidden"
            @click="isOpen = !isOpen"
            @keydown.esc.stop="isOpen = false"
        >
            <BaseIcon
                name="more-horizontal"
                class="size-5"
                fill="currentColor"
                aria-hidden="true"
                stroke="none"
            />
        </button>

        <Transition
            enter-active-class="transition duration-150 ease-out"
            leave-active-class="transition duration-150 ease-in"
            enter-from-class="-translate-y-1 opacity-0"
            leave-to-class="-translate-y-1 opacity-0"
        >
            <div
                v-if="isOpen"
                class="absolute top-full right-0 z-30 mt-1 min-w-40 rounded-xl border border-border bg-surface p-1 shadow-xl md:hidden"
                @keydown.esc.stop="isOpen = false"
            >
                <button
                    type="button"
                    class="w-full cursor-pointer rounded-lg px-4 py-3 text-left text-xs text-white transition-colors hover:bg-pink/10 hover:text-pink"
                    @click="handleEdit"
                >
                    Редактировать
                </button>
            </div>
        </Transition>
    </div>
</template>
