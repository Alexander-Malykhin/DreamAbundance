<script setup>
import { RouterLink } from 'vue-router';
import BaseText from '@ui/BaseText.vue';
</script>

<template>
    <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col gap-2">
            <h1 class="text-2xl font-bold tracking-tight text-white md:text-3xl">
                Обзор<span class="hidden sm:inline"> каталога</span>
            </h1>

            <BaseText size="small">
                <span class="sm:hidden">Каталог вашей «Мечты».</span>

                <span class="hidden sm:inline"> Всё, что видят ваши гости, — в одном месте. </span>
            </BaseText>
        </div>

        <RouterLink
            :to="{ name: 'admin-product-create' }"
            class="inline-flex w-full items-center justify-center rounded-xl bg-pink px-5 py-3 text-sm font-semibold text-on-accent transition-colors duration-300 hover:bg-pink/85 sm:w-auto"
        >
            Добавить товар
        </RouterLink>
    </div>
</template>
