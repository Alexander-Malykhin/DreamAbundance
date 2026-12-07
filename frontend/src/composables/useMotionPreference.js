import { ref, onMounted, onBeforeUnmount } from 'vue';

export function useMotionPreference() {
    const reducedMotion = ref(false);
    let query;

    function update() {
        reducedMotion.value = query.matches;
    }

    onMounted(() => {
        if (!window.matchMedia) return;
        query = window.matchMedia('(prefers-reduced-motion: reduce)');
        update();
        query.addEventListener('change', update);
    });

    onBeforeUnmount(() => query?.removeEventListener('change', update));

    return reducedMotion;
}
