import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useToastStore } from '@/stores/toast.js';

beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
});

describe('Toast notification lifecycle', () => {
    it('expires success notifications while errors remain visible longer', () => {
        const store = useToastStore();
        store.success('Сохранено');
        store.error('Ошибка запроса');
        vi.advanceTimersByTime(4000);
        expect(store.notifications.map((item) => item.message)).toEqual(['Ошибка запроса']);
        vi.advanceTimersByTime(2000);
        expect(store.notifications).toEqual([]);
    });

    it('removes persistent notifications manually and clears scheduled notifications', () => {
        const store = useToastStore();
        const id = store.show('Ожидание', 'info', 0);
        store.warning('Проверьте поля');
        store.remove(id);
        expect(store.notifications).toHaveLength(1);
        store.clear();
        expect(store.notifications).toEqual([]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('cleans up timers when the owning Pinia store is disposed', () => {
        const store = useToastStore();
        store.success('Готово');
        store.$dispose();
        expect(vi.getTimerCount()).toBe(0);
        expect(store.notifications).toEqual([]);
    });
});
