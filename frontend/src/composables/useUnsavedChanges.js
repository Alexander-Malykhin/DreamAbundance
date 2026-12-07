import { ref, watch, toValue, onMounted, onBeforeUnmount } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';

export function useUnsavedChanges({ hasChanges, isBusy = false, onBlocked }) {
    const isModalOpen = ref(false);

    let resolveNavigation = null;
    let stopWatcher = null;

    const resolvePendingNavigation = (allowed) => {
        const resolve = resolveNavigation;

        resolveNavigation = null;
        isModalOpen.value = false;

        resolve?.(allowed);
    };

    const confirmLeave = () => {
        if (toValue(isBusy)) {
            resolvePendingNavigation(false);

            onBlocked?.();

            return;
        }

        resolvePendingNavigation(true);
    };

    const cancelLeave = () => {
        resolvePendingNavigation(false);
    };

    const guard = () => {
        if (resolveNavigation) {
            cancelLeave();
        }

        if (toValue(isBusy)) {
            onBlocked?.();

            return false;
        }

        if (!toValue(hasChanges)) {
            return true;
        }

        return new Promise((resolve) => {
            resolveNavigation = resolve;
            isModalOpen.value = true;
        });
    };

    const handleBeforeUnload = (event) => {
        if (!toValue(hasChanges) && !toValue(isBusy)) {
            return;
        }

        event.preventDefault();
        event.returnValue = '';
    };

    const syncBeforeUnload = (shouldProtect) => {
        if (shouldProtect) {
            window.addEventListener('beforeunload', handleBeforeUnload);
        } else {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        }
    };

    onBeforeRouteLeave(guard);

    onBeforeRouteUpdate((to, from) => {
        if (to.params.id === from.params.id) {
            return true;
        }

        return guard();
    });

    onMounted(() => {
        stopWatcher = watch(
            () => Boolean(toValue(hasChanges) || toValue(isBusy)),
            syncBeforeUnload,
            {
                immediate: true,
                flush: 'sync',
            },
        );
    });

    onBeforeUnmount(() => {
        stopWatcher?.();

        window.removeEventListener('beforeunload', handleBeforeUnload);

        cancelLeave();
    });

    return {
        isModalOpen,
        confirmLeave,
        cancelLeave,
    };
}
