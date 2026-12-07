<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useProductsStore } from '@/stores/products.js';

const productsStore = useProductsStore();

const { stats, filters } = storeToRefs(productsStore);

const tabs = [
    {
        name: 'Все',
        value: null,
        key: 'all',
    },
    {
        name: 'На сайте',
        value: true,
        key: 'active',
    },
    {
        name: 'Скрытые',
        value: false,
        key: 'hidden',
    },
];

const activeTab = computed(() => {
    return tabs.find((tab) => tab.value === filters.value.isActive);
});
</script>

<template>
    <div>
        <div class="md:hidden">
            <span
                class="inline-flex rounded-lg bg-pink px-4 py-3 text-xs font-medium text-on-accent"
            >
                {{ activeTab?.name }}
                {{ stats?.[activeTab?.key] ?? '—' }}
            </span>
        </div>

        <div class="hidden flex-wrap items-center gap-2 md:flex">
            <button
                v-for="tab in tabs"
                :key="tab.key"
                type="button"
                :aria-pressed="filters.isActive === tab.value"
                class="cursor-pointer rounded-lg px-5 py-3 text-sm font-medium transition-colors duration-200"
                :class="
                    filters.isActive === tab.value
                        ? 'bg-pink text-on-accent'
                        : 'text-text-muted hover:bg-pink/10 hover:text-pink'
                "
                @click="productsStore.setFilters({ isActive: tab.value })"
            >
                {{ tab.name }}
                {{ stats?.[tab.key] ?? '—' }}
            </button>
        </div>
    </div>
</template>
