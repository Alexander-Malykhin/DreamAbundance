import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getDashboardStats, getRecentProducts } from '@/api/dashboard.js';

export const useDashboardStore = defineStore('dashboard', () => {
    const stats = ref(null);
    const recentProducts = ref([]);
    const isLoading = ref(false);
    const error = ref(null);

    async function loadDashboard() {
        if (isLoading.value) {
            return;
        }

        isLoading.value = true;
        error.value = null;

        try {
            const [statsResponse, productsResponse] = await Promise.all([
                getDashboardStats(),
                getRecentProducts(),
            ]);

            stats.value = statsResponse;
            recentProducts.value = productsResponse;
        } catch (err) {
            error.value = err.response?.data?.message || 'Не удалось загрузить данные каталога';
        } finally {
            isLoading.value = false;
        }
    }

    return {
        stats,
        recentProducts,
        isLoading,
        error,
        loadDashboard,
    };
});
