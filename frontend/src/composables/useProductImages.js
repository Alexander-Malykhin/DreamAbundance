import { computed, ref } from 'vue';

import {
    getProductImages,
    uploadProductImages,
    updateProductImage,
    deleteProductImage,
    reorderProductImages,
} from '@/api/productImages.js';

export function useProductImages() {
    const isUploading = ref(false);
    const isUpdating = ref(false);
    const isDeleting = ref(false);

    const uploadProgress = ref(0);
    const error = ref(null);
    const isSorting = ref(false);
    const isBusy = computed(
        () => isUploading.value || isUpdating.value || isDeleting.value || isSorting.value,
    );

    async function uploadImages(productId, files) {
        if (isBusy.value) return null;

        isUploading.value = true;
        uploadProgress.value = 0;
        error.value = null;

        try {
            await uploadProductImages(productId, files, (event) => {
                if (event.total > 0) {
                    uploadProgress.value = Math.min(
                        100,
                        Math.max(0, Math.round((event.loaded / event.total) * 100)),
                    );
                }
            });

            return await getProductImages(productId);
        } catch (err) {
            error.value = err.response?.data?.message || 'Не удалось загрузить фотографии';

            return null;
        } finally {
            isUploading.value = false;
        }
    }

    async function setMainImage(productId, imageId) {
        if (isBusy.value) return null;

        isUpdating.value = true;
        error.value = null;

        try {
            await updateProductImage(productId, imageId, {
                isMain: true,
            });

            return await getProductImages(productId);
        } catch (err) {
            error.value = err.response?.data?.message || 'Не удалось изменить главное изображение';

            return null;
        } finally {
            isUpdating.value = false;
        }
    }

    async function updateImageSort(productId, imageId, sort) {
        if (isBusy.value) return null;

        isUpdating.value = true;
        error.value = null;

        try {
            await updateProductImage(productId, imageId, { sort });

            return await getProductImages(productId);
        } catch (err) {
            error.value = err.response?.data?.message || 'Не удалось изменить порядок фотографий';

            return null;
        } finally {
            isUpdating.value = false;
        }
    }

    async function removeImage(productId, imageId) {
        if (isBusy.value) return null;

        isDeleting.value = true;
        error.value = null;

        try {
            await deleteProductImage(productId, imageId);

            return await getProductImages(productId);
        } catch (err) {
            error.value = err.response?.data?.message || 'Не удалось удалить фотографию';

            return null;
        } finally {
            isDeleting.value = false;
        }
    }

    async function reorderImages(productId, images) {
        if (isBusy.value) {
            return null;
        }

        isSorting.value = true;
        error.value = null;

        try {
            return await reorderProductImages(
                productId,
                images.map((image) => image.id),
            );
        } catch (err) {
            error.value = err.response?.data?.message || 'Не удалось сохранить порядок фотографий';

            return null;
        } finally {
            isSorting.value = false;
        }
    }
    return {
        isUploading,
        isUpdating,
        isDeleting,
        uploadProgress,
        error,
        uploadImages,
        setMainImage,
        updateImageSort,
        removeImage,

        isSorting,
        reorderImages,
    };
}
