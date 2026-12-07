import { computed, nextTick, onMounted, ref, toValue, watch } from 'vue';

export function useImageLoading(source) {
    const imageElement = ref(null);
    const loadedSource = ref('');
    const failedSource = ref('');
    const hasImageError = computed(
        () => Boolean(toValue(source)) && failedSource.value === toValue(source),
    );
    const isImageLoading = computed(() => {
        const currentSource = toValue(source);
        return (
            Boolean(currentSource) &&
            loadedSource.value !== currentSource &&
            failedSource.value !== currentSource
        );
    });

    function onImageLoad(event) {
        const src = event.target.getAttribute('src');
        if (src === toValue(source)) {
            loadedSource.value = src;
            failedSource.value = '';
        }
    }

    function onImageError(event) {
        const src = event.target.getAttribute('src');
        if (src === toValue(source)) failedSource.value = src;
    }

    function checkCachedImage() {
        const image = imageElement.value;
        if (!image?.complete || !image.getAttribute('src')) return;
        if (image.naturalWidth > 0) onImageLoad({ target: image });
        else onImageError({ target: image });
    }

    watch(source, async () => {
        failedSource.value = '';
        await nextTick();
        checkCachedImage();
    });
    watch(imageElement, checkCachedImage, { flush: 'post' });
    onMounted(checkCachedImage);

    return { imageElement, isImageLoading, hasImageError, onImageLoad, onImageError };
}
