<template>
    <div
        class="group overflow-hidden border-y border-border-accent bg-accent-wash py-3 text-xs font-semibold uppercase tracking-widest text-text-body sm:py-4"
        aria-hidden="true"
    >
        <div
            class="flex w-max motion-safe:animate-ribbon group-hover:[animation-play-state:paused] motion-reduce:animate-none"
        >
            <div
                v-for="copy in 2"
                :key="copy"
                class="flex min-w-screen shrink-0 items-center justify-around whitespace-nowrap"
            >
                <span class="px-5 sm:px-8">Маленькие радости</span>
                <span class="text-pink">✦</span>
                <span class="px-5 sm:px-8">Кофе</span>
                <span class="text-pink">✦</span>
                <span class="px-5 sm:px-8">Бабл ти</span>
                <span class="text-pink">✦</span>
                <span class="px-5 sm:px-8">Лимонады</span>
                <span class="text-pink">✦</span>
                <span class="px-5 sm:px-8">Десерты</span>
                <span class="text-pink">✦</span>
            </div>
        </div>
    </div>
</template>
