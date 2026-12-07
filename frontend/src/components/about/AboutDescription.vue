<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import BaseButton from '@ui/BaseButton.vue';
import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
</script>

<template>
    <div class="order-1 min-w-0 md:order-2">
        <BaseText size="eyebrow" tone="mint" class="mb-5">Немного о нас</BaseText>
        <BaseHeading id="about-title" size="compact" class="mb-6">
            Здесь можно просто <span class="text-pink">быть собой.</span>
        </BaseHeading>
        <div class="flex flex-col gap-5">
            <BaseText size="lead">
                «Мечта изобилия» — кафе для тех, кто любит маленькие радости и яркие вкусы.
            </BaseText>
            <BaseText>
                Зайти за кофе по пути. Встретиться с друзьями за бабл ти. Попробовать новый десерт
                или выбрать торт к празднику. Мы собираем эти простые моменты в одно уютное место.
            </BaseText>
            <BaseText>
                Неоновый свет, любимый напиток и время для себя. Ни в чём себе не отказывай.
            </BaseText>
        </div>
        <ul class="mt-6 flex flex-wrap gap-2 text-xs text-text-muted">
            <li class="rounded-full border border-border px-3 py-2">Кофе и бабл ти</li>
            <li class="rounded-full border border-border px-3 py-2">Яркие лимонады</li>
            <li class="rounded-full border border-border px-3 py-2">Десерты на заказ</li>
        </ul>
        <BaseButton href="#contacts" theme="text" class="mt-8">
            Заглянуть в гости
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
