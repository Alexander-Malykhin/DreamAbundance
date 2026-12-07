<script setup>
import MainContainer from '@ui/MainContainer.vue';
import FooterContacts from './FooterContacts.vue';
import HeaderLogo from '@components/header/HeaderLogo.vue';
import BaseButton from '@ui/BaseButton.vue';
import BaseText from '@ui/BaseText.vue';
</script>

<template>
    <footer class="bg-background-footer pb-6 pt-10 sm:pt-12">
        <MainContainer>
            <div
                class="flex flex-col items-start gap-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
            >
                <HeaderLogo compact />

                <BaseText size="small">Ни в чём себе не отказывай.</BaseText>
                <BaseButton href="#custom" theme="secondary" size="small">
                    Обсудить десерт
                </BaseButton>

                <FooterContacts />
            </div>

            <div
                class="py-8 text-3xl font-bold leading-tight tracking-tight text-pink/60 sm:text-5xl md:text-6xl lg:py-12 lg:text-7xl xl:text-8xl 2xl:text-9xl"
                aria-hidden="true"
            >
                МЕЧТА ИЗОБИЛИЯ
            </div>
            <div
                class="flex flex-col items-start gap-3 border-t border-border pt-5 text-xs text-text-muted sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:gap-6"
            >
                <span>Кофе. Десерты. Хорошее настроение.</span>
                <span>© 2026 Мечта изобилия</span>
                <span>Изображения напитков — визуализации.</span>
            </div>
        </MainContainer>
    </footer>
</template>
