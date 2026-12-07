<script setup>
import cakes from '@/assets/desserts/cakes.webp';
import cakesSmall from '@/assets/desserts/cakes-640.webp';
import cakesMedium from '@/assets/desserts/cakes-960.webp';
import cakesLarge from '@/assets/desserts/cakes-1280.webp';
import MainContainer from '@ui/MainContainer.vue';
import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import BaseButton from '@ui/BaseButton.vue';

const cakesSrcset = `${cakesSmall} 640w, ${cakesMedium} 960w, ${cakesLarge} 1280w, ${cakes} 1536w`;
</script>

<template>
    <section
        id="custom"
        class="relative isolate overflow-clip py-16 md:py-20 xl:py-24"
        aria-labelledby="custom-title"
    >
        <div
            class="pointer-events-none absolute inset-0 -z-10 bg-radial from-pink/5 to-transparent"
            aria-hidden="true"
        />

        <MainContainer>
            <div class="grid grid-cols-1 items-center gap-8 md:grid-cols-2 lg:gap-12">
                <div data-reveal>
                    <BaseText size="eyebrow" tone="mint" class="mb-5">
                        Сладкое для особенного повода
                    </BaseText>
                    <BaseHeading id="custom-title" class="mb-6">
                        Десерты<br />
                        <span class="text-pink"
                            >любой<br class="hidden md:block" />
                            сложности.</span
                        >
                    </BaseHeading>
                    <BaseText size="lead" class="mb-4">Ваша идея — наше вдохновение.</BaseText>
                    <BaseText class="max-w-lg">
                        Создаём торты и десерты любой сложности: для дней рождения, семейных
                        праздников и особенных событий. Подберём вкус, размер и оформление под вашу
                        идею.
                    </BaseText>

                    <ul class="mt-6 flex max-w-lg flex-wrap gap-3 text-xs text-pink-soft">
                        <li class="flex items-center gap-2">
                            <span class="text-base text-pink" aria-hidden="true">✧</span>
                            Индивидуальный дизайн
                        </li>
                        <li class="flex items-center gap-2">
                            <span class="text-base text-pink" aria-hidden="true">✧</span>
                            Ваши идеи и референсы
                        </li>
                        <li class="flex items-center gap-2">
                            <span class="text-base text-pink" aria-hidden="true">✧</span>
                            Декор под событие
                        </li>
                    </ul>

                    <BaseButton id="dessert-order-link" href="#contacts" class="mt-8">
                        Хочу свой десерт
                    </BaseButton>
                    <BaseText size="caption" tone="muted" class="mt-4">
                        Расскажите о задумке — обсудим все детали.
                    </BaseText>
                </div>

                <div class="relative flex min-w-0 items-center justify-center py-8" data-reveal>
                    <div
                        class="pointer-events-none absolute inset-8 rounded-full border border-pink/10 bg-radial from-pink/10 to-transparent lg:inset-12"
                        aria-hidden="true"
                    />
                    <img
                        :src="cakes"
                        :srcset="cakesSrcset"
                        sizes="(min-width: 1536px) 712px, (min-width: 1280px) 584px, (min-width: 1024px) 456px, (min-width: 768px) 344px, (min-width: 640px) 592px, calc(100vw - 32px)"
                        alt="Розовый и голубой праздничные торты по работам кафе"
                        width="1536"
                        height="1024"
                        loading="lazy"
                        decoding="async"
                        class="relative w-full -rotate-3 drop-shadow-2xl"
                    />
                    <div
                        class="absolute top-0 right-0 flex size-24 rotate-12 flex-col items-center justify-center rounded-full border border-pink/40 bg-pink/5 text-center text-xs leading-tight tracking-wide text-pink-soft sm:right-4 lg:size-28"
                        aria-hidden="true"
                    >
                        СДЕЛАНО<br />ДЛЯ ВАШЕГО
                        <b class="mt-1 text-xl tracking-tight">«ВАУ»</b>
                    </div>
                </div>
            </div>

            <ol
                class="mt-10 grid grid-cols-1 gap-6 border-t border-border pt-8 md:mt-12 md:grid-cols-3 lg:gap-10"
                aria-label="Как заказать десерт"
                data-reveal
            >
                <li class="flex gap-3">
                    <span class="w-10 shrink-0 text-3xl text-pink" aria-hidden="true">✧</span>
                    <div>
                        <BaseHeading as="h3" size="small">Поделитесь идеей</BaseHeading>
                        <BaseText size="small" tone="muted">Повод, дата и ваши пожелания.</BaseText>
                    </div>
                </li>
                <li class="flex gap-3">
                    <span class="w-10 shrink-0 text-3xl text-pink" aria-hidden="true">✦</span>
                    <div>
                        <BaseHeading as="h3" size="small">Выберем детали</BaseHeading>
                        <BaseText size="small" tone="muted">Вкус, размер и оформление.</BaseText>
                    </div>
                </li>
                <li class="flex gap-3">
                    <span class="w-10 shrink-0 text-3xl text-pink" aria-hidden="true">♡</span>
                    <div>
                        <BaseHeading as="h3" size="small">Создадим ваш десерт</BaseHeading>
                        <BaseText size="small" tone="muted"
                            >Особенный, как и ваш праздник.</BaseText
                        >
                    </div>
                </li>
            </ol>
        </MainContainer>
    </section>
</template>
