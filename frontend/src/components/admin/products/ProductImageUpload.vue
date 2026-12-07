<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref } from 'vue';

const props = defineProps({
    disabled: {
        type: Boolean,
        default: false,
    },

    isUploading: {
        type: Boolean,
        default: false,
    },

    progress: {
        type: Number,
        default: 0,
    },
});

const emit = defineEmits(['upload']);

const fileInput = ref(null);
const isDragging = ref(false);

const openFilePicker = () => {
    if (!props.disabled && !props.isUploading) {
        fileInput.value?.click();
    }
};

const handleChange = (event) => {
    const files = Array.from(event.target.files || []);

    if (files.length) {
        emit('upload', files);
    }

    event.target.value = '';
};

const handleDrop = (event) => {
    isDragging.value = false;

    if (props.disabled || props.isUploading) return;

    const files = Array.from(event.dataTransfer.files || []);

    if (files.length) {
        emit('upload', files);
    }
};
</script>

<template>
    <div
        class="flex min-h-48 min-w-0 flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-background p-6 text-center transition-colors duration-300"
        :class="isDragging ? 'border-pink bg-pink/5' : 'border-border'"
        @dragover.prevent="isDragging = !disabled && !isUploading"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="handleDrop"
    >
        <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            :disabled="disabled || isUploading"
            class="hidden"
            @change="handleChange"
        />

        <template v-if="isUploading">
            <span class="text-sm font-medium text-white">
                {{ progress === 100 ? 'Обработка фотографий...' : 'Загрузка фотографий...' }}
            </span>

            <div class="h-2 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
                <div
                    class="h-full rounded-full bg-pink transition-all duration-300"
                    :style="{ width: `${progress}%` }"
                />
            </div>

            <span class="text-xs text-pink"> {{ progress }}% </span>
        </template>

        <template v-else>
            <BaseIcon
                name="upload"
                class="size-8 text-text-muted"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            />

            <button
                type="button"
                :disabled="disabled"
                class="cursor-pointer text-sm font-medium text-white transition-colors hover:text-pink disabled:cursor-not-allowed disabled:opacity-50"
                @click="openFilePicker"
            >
                Добавить фотографии
            </button>

            <p class="hidden text-xs text-text-muted md:block">Или перетащите файлы сюда</p>

            <p class="text-xs leading-relaxed text-text-muted">
                JPEG, PNG, WebP · до 5 МиБ на файл
                <br />
                До 5 файлов за раз · до 10 у товара
            </p>
        </template>
    </div>
</template>
