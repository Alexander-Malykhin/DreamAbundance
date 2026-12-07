<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import logo from '@assets/logo/logo.webp';
import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import BaseButton from '@ui/BaseButton.vue';
</script>

<template>
    <div class="flex min-w-0 flex-col items-start gap-6 p-6 sm:p-8 xl:p-10">
        <img
            :src="logo"
            alt="Мечта изобилия"
            width="256"
            height="256"
            loading="lazy"
            decoding="async"
            class="size-16 rounded-full sm:size-20"
        />
        <BaseHeading as="h3" size="card">Будем рады видеть вас</BaseHeading>
        <BaseText>
            Сделайте небольшую паузу в своём дне. Мы оставили для неё немного неонового света и
            сладкого настроения.
        </BaseText>
        <div class="flex w-full flex-col gap-3 border-t border-border pt-6">
            <BaseText size="eyebrow" tone="muted">Адрес кафе</BaseText>
            <address class="text-base leading-relaxed not-italic">
                Колхозная ул., 1К, Изобильный
            </address>
            <BaseText size="caption" tone="muted">
                Ждём вас за любимыми напитками и десертами.
            </BaseText>
        </div>
        <BaseButton
            href="https://yandex.ru/maps/org/mechta_izobiliya/230357977461/"
            theme="secondary"
            size="small"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Открыть кафе в Яндекс Картах, в новой вкладке"
        >
            Открыть на карте
            <BaseIcon
                name="arrow-up-right"
                class="size-4 shrink-0"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            />
        </BaseButton>
    </div>
</template>
