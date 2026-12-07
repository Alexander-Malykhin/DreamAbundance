<script setup>
import { ref } from 'vue';

import Header from '@components/header/Header.vue';
import Hero from '@components/hero/Hero.vue';
import BrandRibbon from '@components/hero/BrandRibbon.vue';

import Menu from '@components/menu/Menu.vue';
import MenuProductModal from '@components/menu/MenuProductModal.vue';

import About from '@components/about/About.vue';
import CustomDesserts from '@components/custom/CustomDesserts.vue';
import Meeting from '@components/meeting/Meeting.vue';
import Footer from '@components/footer/Footer.vue';

import { usePageMotion } from '@/composables/usePageMotion.js';

const root = ref(null);
const selectedProduct = ref(null);

const { progress, activeSection, scrolled } = usePageMotion(root);

function showItem(item) {
    if (item) selectedProduct.value = item;
}

function closeProduct() {
    selectedProduct.value = null;
}
</script>

<template>
    <div ref="root">
        <a
            href="#main"
            class="fixed top-4 left-4 z-50 -translate-y-32 rounded-xl bg-pink px-4 py-3 text-on-accent focus:translate-y-0"
        >
            Перейти к содержимому
        </a>

        <Header :progress="progress" :scrolled="scrolled" :active="activeSection" />

        <main id="main" tabindex="-1">
            <Hero />

            <BrandRibbon />

            <Menu @select="showItem" />

            <About />

            <CustomDesserts />

            <Meeting />
        </main>

        <Footer />

        <MenuProductModal
            v-if="selectedProduct"
            :key="selectedProduct.id"
            :item="selectedProduct"
            @close="closeProduct"
        />
    </div>
</template>
