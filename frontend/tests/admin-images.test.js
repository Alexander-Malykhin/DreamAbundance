import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useProductImages } from '@/composables/useProductImages.js';
import * as imageApi from '@/api/productImages.js';
import { apiError, deferred } from './helpers/deferred.js';

vi.mock('@/api/productImages.js', () => ({
    getProductImages: vi.fn(),
    uploadProductImages: vi.fn(),
    updateProductImage: vi.fn(),
    deleteProductImage: vi.fn(),
    reorderProductImages: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

describe('Product image operations', () => {
    it('saves the entire ordering in one atomic request with no per-image updates', async () => {
        const images = [
            { id: 2, sort: 1, isMain: true },
            { id: 1, sort: 2, isMain: false },
        ];
        imageApi.reorderProductImages.mockResolvedValue(images);
        const state = useProductImages();
        expect(await state.reorderImages(7, [{ id: 2 }, { id: 1 }])).toEqual(images);
        expect(imageApi.reorderProductImages).toHaveBeenCalledWith(7, [2, 1]);
        expect(imageApi.updateProductImage).not.toHaveBeenCalled();
        expect(imageApi.getProductImages).not.toHaveBeenCalled();
        expect(state.isSorting.value).toBe(false);
    });

    it('blocks upload, deletion and main-image changes during reordering', async () => {
        const request = deferred();
        imageApi.reorderProductImages.mockReturnValue(request.promise);
        const state = useProductImages();
        const pending = state.reorderImages(7, [{ id: 1 }]);
        expect(await state.uploadImages(7, [])).toBe(null);
        expect(await state.removeImage(7, 1)).toBe(null);
        expect(await state.setMainImage(7, 1)).toBe(null);
        expect(await state.updateImageSort(7, 1, 2)).toBe(null);
        expect(imageApi.uploadProductImages).not.toHaveBeenCalled();
        expect(imageApi.deleteProductImage).not.toHaveBeenCalled();
        expect(imageApi.updateProductImage).not.toHaveBeenCalled();
        request.resolve([{ id: 1 }]);
        await pending;
        expect(state.isSorting.value).toBe(false);
    });

    it('reports a stale image set and permits another attempt', async () => {
        imageApi.reorderProductImages
            .mockRejectedValueOnce(apiError(409, 'Обновите список фотографий'))
            .mockResolvedValueOnce([{ id: 1 }]);
        const state = useProductImages();
        expect(await state.reorderImages(7, [{ id: 1 }])).toBe(null);
        expect(state.error.value).toBe('Обновите список фотографий');
        expect(state.isSorting.value).toBe(false);
        expect(await state.reorderImages(7, [{ id: 1 }])).toEqual([{ id: 1 }]);
        expect(state.error.value).toBe(null);
    });

    it('reports upload progress and returns the complete refreshed gallery', async () => {
        const gallery = [{ id: 1 }, { id: 2 }];
        imageApi.uploadProductImages.mockImplementation(async (_id, _files, progress) => {
            progress({ loaded: 11, total: 10 });
        });
        imageApi.getProductImages.mockResolvedValue(gallery);
        const state = useProductImages();
        expect(
            await state.uploadImages(7, [new File(['test'], 'photo.webp', { type: 'image/webp' })]),
        ).toEqual(gallery);
        expect(state.uploadProgress.value).toBe(100);
        expect(state.isUploading.value).toBe(false);
    });

    it('treats deletion of the last photo as a successful empty gallery', async () => {
        imageApi.deleteProductImage.mockResolvedValue();
        imageApi.getProductImages.mockResolvedValue([]);
        const state = useProductImages();
        expect(await state.removeImage(7, 1)).toEqual([]);
        expect(state.error.value).toBe(null);
        expect(state.isDeleting.value).toBe(false);
    });
});
