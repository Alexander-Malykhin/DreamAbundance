<script setup>
import DashboardStatCard from './DashboardStatCard.vue';

import coffeeIcon from '@assets/admin/coffee.svg';
import categoriesIcon from '@assets/admin/categories.svg';
import eyeIcon from '@assets/admin/eye.svg';
import eyeOffIcon from '@assets/admin/eye-off.svg';

defineProps({
    stats: {
        type: Object,
        default: null,
    },
});
</script>

<template>
    <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DashboardStatCard
            title="Всего товаров"
            :value="stats?.products ?? '—'"
            description="В вашем каталоге"
            :icon="coffeeIcon"
            color="text-pink"
        />

        <DashboardStatCard
            title="На сайте"
            :value="stats?.activeProducts ?? '—'"
            description="Видны вашим гостям"
            :icon="eyeIcon"
            color="text-mint"
        />

        <DashboardStatCard
            title="Скрыты"
            :value="stats?.hiddenProducts ?? '—'"
            description="Можно опубликовать снова"
            :icon="eyeOffIcon"
            color="text-yellow-300"
        />

        <DashboardStatCard
            title="Категории"
            :value="stats?.categories ?? '—'"
            description="Для удобного выбора"
            :icon="categoriesIcon"
        />
    </div>
</template>
