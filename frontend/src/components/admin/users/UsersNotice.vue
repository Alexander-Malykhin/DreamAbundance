<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
</script>

<template>
    <div
        class="flex min-w-0 items-start gap-3 rounded-xl border border-pink/10 bg-pink/10 p-4 sm:p-5"
    >
        <BaseIcon
            name="shield-check"
            class="mt-0.5 size-5 shrink-0 text-pink"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        />

        <div class="flex min-w-0 flex-col gap-1.5">
            <h3 class="hidden text-sm font-medium text-pink xl:block">
                Текущая учётная запись защищена
            </h3>

            <h3 class="text-sm font-medium text-pink xl:hidden">Одинаковый доступ к каталогу</h3>

            <p class="text-xs leading-relaxed text-text-muted">
                Нельзя удалить или отключить себя и последнего активного администратора.
            </p>
        </div>
    </div>
</template>
