<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed, ref, nextTick, onMounted, onBeforeUnmount } from 'vue';

import ProductImageCard from './ProductImageCard.vue';
import ProductImageUpload from './ProductImageUpload.vue';
import ProductImageDeleteModal from './ProductImageDeleteModal.vue';

import { useProductImages } from '@/composables/useProductImages.js';
import { useToastStore } from '@/stores/toast.js';

const props = defineProps({
    productId: {
        type: Number,
        default: null,
    },

    disabled: {
        type: Boolean,
        default: false,
    },
});

const images = defineModel('images', {
    type: Array,
    default: () => [],
});

const emit = defineEmits(['busy-change']);

const toastStore = useToastStore();

const imageToDelete = ref(null);
const deleteModal = ref(null);

const isConfirmingDelete = ref(false);
const isDeleteSuccessful = ref(false);
const isExecuting = ref(false);

const draggedImageId = ref(null);
const dragOverImageId = ref(null);
const canDrag = ref(false);
let pointerQuery;

const syncPointer = () => {
    canDrag.value = pointerQuery.matches;
};

onMounted(() => {
    pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    syncPointer();
    pointerQuery.addEventListener('change', syncPointer);
});

onBeforeUnmount(() => {
    pointerQuery?.removeEventListener('change', syncPointer);
});

const {
    isUploading,
    isUpdating,
    isDeleting,
    isSorting,
    uploadProgress,
    error,
    uploadImages,
    removeImage,
    reorderImages,
} = useProductImages();

const isBusy = computed(() => {
    return (
        props.disabled ||
        isExecuting.value ||
        isUploading.value ||
        isUpdating.value ||
        isDeleting.value ||
        isSorting.value ||
        isConfirmingDelete.value ||
        isDeleteSuccessful.value
    );
});

const executeOperation = async (operation, successMessage, errorMessage, notifyError = true) => {
    if (isExecuting.value) return false;

    isExecuting.value = true;

    emit('busy-change', true);

    try {
        const result = await operation();

        if (!Array.isArray(result)) {
            error.value ||= errorMessage;
            if (notifyError) toastStore.error(error.value);

            return false;
        }

        images.value = result;

        if (successMessage) {
            toastStore.success(successMessage);
        }

        return true;
    } catch {
        error.value = errorMessage;
        if (notifyError) toastStore.error(errorMessage);

        return false;
    } finally {
        isExecuting.value = false;

        if (!isConfirmingDelete.value) {
            emit('busy-change', false);
        }
    }
};

const handleUpload = async (files) => {
    if (!props.productId || isBusy.value || !files.length) return;

    error.value = null;

    if (files.length > 5) {
        toastStore.warning('За один раз можно загрузить не более 5 фотографий');

        return;
    }

    if (images.value.length + files.length > 10) {
        toastStore.warning('У товара может быть не более 10 фотографий');

        return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    for (const file of files) {
        if (!allowedTypes.includes(file.type)) {
            toastStore.warning('Допустимые форматы: JPEG, PNG и WebP');

            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toastStore.warning(`Файл «${file.name}» превышает размер 5 МиБ`);

            return;
        }

        if (!file.size) {
            toastStore.warning(`Файл «${file.name}» пустой`);

            return;
        }
    }

    await executeOperation(
        () => uploadImages(props.productId, files),
        files.length === 1
            ? 'Фотография успешно загружена'
            : `Фотографии успешно загружены: ${files.length}`,
        'Не удалось загрузить фотографии',
    );
};

const moveImage = async (imageId, targetIndex, successMessage = 'Порядок фотографий изменён') => {
    if (!props.productId || isBusy.value) return;

    const reordered = [...images.value];

    const currentIndex = reordered.findIndex((image) => image.id === imageId);

    if (
        currentIndex === -1 ||
        !Number.isInteger(targetIndex) ||
        targetIndex < 0 ||
        targetIndex >= reordered.length
    ) {
        return;
    }

    const [image] = reordered.splice(currentIndex, 1);

    reordered.splice(targetIndex, 0, image);

    const hasChanges = reordered.some(
        (item, index) => item.sort !== index + 1 || item.isMain !== (index === 0),
    );

    if (currentIndex === targetIndex && !hasChanges) return;

    await executeOperation(
        () => reorderImages(props.productId, reordered),
        successMessage,
        'Не удалось сохранить порядок фотографий',
    );
};

const handleSetMain = async (imageId) => {
    await moveImage(imageId, 0, 'Главное фото успешно обновлено');
};

const handleChangeSort = async (imageId, sort) => {
    if (!props.productId || isBusy.value) return;

    if (!Number.isInteger(sort) || sort < 1 || sort > images.value.length) {
        toastStore.warning(`Укажите порядок от 1 до ${images.value.length}`);

        return;
    }

    await moveImage(imageId, sort - 1);
};

const handleDelete = (image) => {
    if (!props.productId || isBusy.value) return;

    isDeleteSuccessful.value = false;
    error.value = null;
    imageToDelete.value = image;
};

const handleConfirmDelete = async (image) => {
    if (!props.productId || isBusy.value) return;

    isConfirmingDelete.value = true;

    const success = await executeOperation(
        () => removeImage(props.productId, image.id),
        null,
        'Не удалось удалить фотографию',
        false,
    );

    isConfirmingDelete.value = false;

    if (!success) {
        emit('busy-change', false);

        return;
    }

    isDeleteSuccessful.value = true;

    await nextTick();

    deleteModal.value?.close();
};

const handleCloseDelete = () => {
    imageToDelete.value = null;

    if (isDeleteSuccessful.value) {
        toastStore.success('Фотография успешно удалена');
    }

    isDeleteSuccessful.value = false;
    isConfirmingDelete.value = false;

    emit('busy-change', false);
};

const handleDragStart = (event, image) => {
    if (
        !canDrag.value ||
        isBusy.value ||
        !event.dataTransfer ||
        event.target.closest('button, input, textarea, select')
    ) {
        event.preventDefault();

        return;
    }

    draggedImageId.value = image.id;

    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(image.id));
};

const handleDragOver = (event, image) => {
    if (isBusy.value || draggedImageId.value === null || draggedImageId.value === image.id) {
        dragOverImageId.value = null;

        return;
    }

    event.preventDefault();

    if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
    }

    dragOverImageId.value = image.id;
};

const handleDragLeave = (event, image) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
        return;
    }

    if (dragOverImageId.value === image.id) {
        dragOverImageId.value = null;
    }
};

const handleDragEnd = () => {
    draggedImageId.value = null;
    dragOverImageId.value = null;
};

const handleDrop = async (event, targetImage) => {
    event.preventDefault();

    const sourceId = draggedImageId.value;

    handleDragEnd();

    if (!props.productId || isBusy.value || sourceId === null) return;

    const targetIndex = images.value.findIndex((image) => image.id === targetImage.id);

    await moveImage(sourceId, targetIndex);
};
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
        :aria-busy="isBusy"
    >
        <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-white">Фотографии</h2>

            <div class="flex flex-wrap items-center justify-end gap-3">
                <span
                    v-if="isSorting"
                    class="flex items-center gap-2 text-xs text-pink"
                    role="status"
                >
                    <span
                        class="size-3 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                    />

                    Сохранение порядка...
                </span>

                <span class="text-xs text-text-muted"> {{ images.length }}/10 </span>
            </div>
        </div>

        <div
            v-if="!productId"
            class="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-background px-5 py-10 text-center"
        >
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

            <span class="text-sm font-medium text-white"> Сначала создайте товар </span>

            <p class="max-w-xs text-xs leading-relaxed text-text-muted">
                Загрузка станет доступна после создания товара.
            </p>
        </div>

        <template v-else>
            <TransitionGroup
                tag="div"
                class="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3"
                move-class="transition-transform duration-300 ease-in-out motion-reduce:transition-none"
                enter-active-class="transition duration-300 ease-out motion-reduce:transition-none"
                leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
                enter-from-class="scale-95 opacity-0"
                enter-to-class="scale-100 opacity-100"
                leave-from-class="scale-100 opacity-100"
                leave-to-class="scale-95 opacity-0"
            >
                <div
                    v-for="image in images"
                    :key="image.id"
                    class="min-w-0 rounded-xl transition-[opacity,box-shadow] duration-200 motion-reduce:transition-none"
                    :class="{
                        'opacity-40': draggedImageId === image.id,
                        'ring-2 ring-pink': dragOverImageId === image.id,
                        'cursor-grab active:cursor-grabbing': canDrag && !isBusy,
                    }"
                    :draggable="canDrag && !isBusy"
                    @dragstart="handleDragStart($event, image)"
                    @dragover="handleDragOver($event, image)"
                    @dragleave="handleDragLeave($event, image)"
                    @dragend="handleDragEnd"
                    @drop="handleDrop($event, image)"
                >
                    <ProductImageCard
                        :image="image"
                        :max-sort="images.length"
                        :disabled="isBusy"
                        class="h-full"
                        @set-main="handleSetMain"
                        @change-sort="handleChangeSort"
                        @delete="handleDelete"
                    />
                </div>

                <ProductImageUpload
                    v-if="images.length < 10"
                    key="upload"
                    :disabled="isBusy"
                    :is-uploading="isUploading"
                    :progress="uploadProgress"
                    :class="{
                        'sm:col-span-2 2xl:col-span-3': !images.length,
                    }"
                    @upload="handleUpload"
                />
            </TransitionGroup>

            <p v-if="images.length >= 10" class="text-xs text-text-muted">
                Достигнуто максимальное количество фотографий.
            </p>
        </template>

        <p class="text-xs leading-relaxed text-text-muted">
            Первая фотография является главной и отображается в каталоге.

            <span class="hidden pointer-fine:inline">
                Перетаскивайте фотографии, чтобы изменить их порядок.
            </span>

            <span class="pointer-fine:hidden">
                Для изменения порядка используйте числовое поле.
            </span>
        </p>

        <ProductImageDeleteModal
            v-if="imageToDelete"
            ref="deleteModal"
            :image="imageToDelete"
            :is-deleting="isDeleting || isConfirmingDelete"
            :error="error"
            @close="handleCloseDelete"
            @confirm="handleConfirmDelete"
        />
    </section>
</template>
