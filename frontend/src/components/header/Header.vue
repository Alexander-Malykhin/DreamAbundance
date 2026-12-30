<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import MainContainer from '@ui/MainContainer.vue';
import BaseButton from '@ui/BaseButton.vue';
import HeaderLogo from './HeaderLogo.vue';
import HeaderNavigation from './HeaderNavigation.vue';
import HeaderBurger from './HeaderBurger.vue';

defineProps({ scrolled: Boolean, active: String, progress: { type: Number, default: 0 } });

const open = ref(false);
const header = ref(null);

function close() {
    open.value = false;
}

function keydown(event) {
    if (event.key === 'Escape' && open.value) {
        close();
        header.value?.querySelector('.burger')?.focus();
    }
}

function outside(event) {
    if (!header.value?.contains(event.target)) close();
}

function resize() {
    const burger = header.value?.querySelector('.burger');
    if (burger && getComputedStyle(burger).display === 'none') close();
}

onMounted(() => {
    document.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', resize);
});

onBeforeUnmount(() => {
    document.removeEventListener('keydown', keydown);
    document.removeEventListener('pointerdown', outside);
    window.removeEventListener('resize', resize);
});
</script>

<template>
    <header
        ref="header"
        class="fixed inset-x-0 top-0 z-40 border-b border-border-subtle transition-colors duration-300 motion-reduce:transition-none"
        :class="(scrolled || open) && 'bg-header-glass shadow-xl backdrop-blur-xl'"
    >
        <div
            class="absolute inset-x-0 top-0 h-0.5 origin-left bg-linear-to-r from-pink to-mint"
            :style="{ transform: `scaleX(${progress})` }"
            aria-hidden="true"
        />
        <MainContainer class="flex min-h-20 items-center justify-between gap-6 lg:min-h-24">
            <HeaderLogo @click="close" />
            <HeaderNavigation :active="active" />
            <div class="hidden xl:block">
                <BaseButton href="#custom" theme="secondary" size="small">
                    Заказать десерт
                </BaseButton>
            </div>
            <HeaderBurger :open="open" @toggle="open = !open" />
        </MainContainer>
        <div
            class="mobile-panel grid lg:hidden"
            :class="open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
            :inert="open ? null : true"
            :aria-hidden="!open"
        >
            <div class="min-h-0 overflow-clip">
                <HeaderNavigation id="mobile-menu" mobile :active="active" @navigate="close">
                    <BaseButton href="#custom" size="small" @click="close"
                        >Заказать десерт</BaseButton
                    >
                </HeaderNavigation>
            </div>
        </div>
    </header>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
    .mobile-panel {
        transition:
            grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 200ms ease;
    }
}
</style>
