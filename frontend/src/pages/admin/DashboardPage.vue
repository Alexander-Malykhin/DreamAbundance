<script setup>
import { useRouter } from 'vue-router';
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useDashboardStore } from '@/stores/dashboard.js';

import DashboardHeading from '@components/admin/dashboard/DashboardHeading.vue';
import DashboardStats from '@components/admin/dashboard/DashboardStats.vue';
import DashboardProducts from '@components/admin/dashboard/DashboardProducts.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';

const dashboardStore = useDashboardStore();
const router = useRouter();

const { stats, recentProducts, isLoading, error } = storeToRefs(dashboardStore);

onMounted(() => {
    dashboardStore.loadDashboard();
});

const handleEditProduct = (id) => {
    router.push({
        name: 'admin-product-edit',
        params: { id },
    });
};
</script>

<template>
    <div class="flex min-w-0 flex-col gap-6">
        <DashboardHeading />

        <div
            v-if="error"
            role="alert"
            class="flex flex-col items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
            {{ error }}

            <button
                type="button"
                class="cursor-pointer font-medium underline"
                @click="dashboardStore.loadDashboard()"
            >
                Повторить запрос
            </button>
        </div>

        <div
            v-if="isLoading && !stats"
            class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
            aria-label="Загрузка статистики"
            role="status"
        >
            <span class="sr-only">Загрузка статистики…</span>
            <div
                v-for="index in 4"
                :key="index"
                aria-hidden="true"
                class="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5 xl:p-6"
            >
                <BaseSkeleton class="h-4 w-2/3" />

                <BaseSkeleton class="h-8 w-12" />

                <BaseSkeleton class="h-3 w-full" />
            </div>
        </div>

        <DashboardStats v-else :stats="stats" :aria-busy="isLoading" />

        <DashboardProducts
            v-if="!error || recentProducts.length"
            :products="recentProducts"
            :is-loading="isLoading"
            @edit-product="handleEditProduct"
        />
    </div>
</template>
