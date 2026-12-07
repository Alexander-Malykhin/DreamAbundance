<script setup>
import MainContainer from '@ui/MainContainer.vue';
import AboutDescription from './AboutDescription.vue';
import AboutImage from './AboutImage.vue';
</script>

<template>
    <section
        id="about"
        class="border-y border-border-subtle bg-linear-135 from-surface-top to-surface-bottom to-80% py-16 md:py-20 xl:py-24"
        aria-labelledby="about-title"
    >
        <MainContainer
            class="grid grid-cols-1 items-center gap-12 md:grid-cols-2 md:gap-10 lg:gap-16 xl:gap-24"
        >
            <AboutImage data-reveal />
            <AboutDescription data-reveal />
        </MainContainer>
    </section>
</template>
