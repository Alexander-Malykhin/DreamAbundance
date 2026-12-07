import { defineStore } from 'pinia';
import { ref, onScopeDispose } from 'vue';

export const useToastStore = defineStore('toast', () => {
    const notifications = ref([]);
    const timers = new Map();

    let nextId = 0;

    function remove(id) {
        clearTimeout(timers.get(id));
        timers.delete(id);

        notifications.value = notifications.value.filter((notification) => notification.id !== id);
    }

    function show(message, type = 'success', duration = 4000) {
        const id = ++nextId;

        notifications.value.push({
            id,
            message,
            type,
        });

        if (duration > 0) {
            timers.set(
                id,
                setTimeout(() => remove(id), duration),
            );
        }

        return id;
    }

    function success(message) {
        return show(message, 'success');
    }

    function error(message) {
        return show(message, 'error', 6000);
    }

    function warning(message) {
        return show(message, 'warning', 5000);
    }

    function info(message) {
        return show(message, 'info');
    }

    function clear() {
        timers.forEach((timer) => clearTimeout(timer));
        timers.clear();

        notifications.value = [];
    }

    onScopeDispose(clear);

    return {
        notifications,
        show,
        remove,
        success,
        error,
        warning,
        info,
        clear,
    };
});
