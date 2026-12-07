<script setup>
import BaseText from '@ui/BaseText.vue';
import { RouterLink } from 'vue-router';

defineProps({
    total: {
        type: Number,
        default: 0,
    },
});
</script>

<template>
    <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col gap-2">
            <h1 class="text-2xl font-bold tracking-tight text-white md:text-3xl">Товары</h1>

            <BaseText size="small">
                <span class="xl:hidden"> {{ total }} в каталоге </span>

                <span class="hidden xl:inline">
                    Управляйте меню, ценами и видимостью на сайте.
                </span>
            </BaseText>
        </div>

        <RouterLink
            :to="{ name: 'admin-product-create' }"
            class="flex w-full items-center justify-center rounded-lg bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 sm:w-auto"
        >
            Добавить товар
        </RouterLink>
    </div>
</template>
