<script setup>
import logo from '@/assets/logo/logo.webp';

defineProps({ compact: Boolean });
</script>

<template>
    <a
        href="#home"
        class="brand flex w-fit shrink-0 items-center gap-3"
        aria-label="Мечта изобилия — на главную"
    >
        <img
            :src="logo"
            alt=""
            width="256"
            height="256"
            decoding="async"
            class="rounded-full object-cover"
            :class="compact ? 'size-12' : 'size-12 sm:size-16'"
        />
        <span
            class="font-bold leading-tight tracking-wider"
            :class="compact ? 'text-base' : 'text-lg sm:text-xl'"
        >
            МЕЧТА
            <span class="mt-1 block text-xs font-semibold tracking-widest">ИЗОБИЛИЯ</span>
        </span>
    </a>
</template>
