<script setup>
import mapIllustration from '@assets/meeting/cafe-map.svg';
</script>

<template>
    <div
        class="relative isolate min-h-80 overflow-hidden bg-map-ground sm:min-h-96 lg:min-h-128"
        role="group"
        aria-label="Схематичное оформление карты. Точный маршрут доступен в Яндекс Картах."
    >
        <img
            :src="mapIllustration"
            width="900"
            height="600"
            alt=""
            loading="lazy"
            decoding="async"
            aria-hidden="true"
            class="absolute inset-0 size-full object-cover opacity-80"
        />

        <div
            class="pointer-events-none absolute inset-0 bg-linear-to-t from-surface/50 to-transparent to-50%"
            aria-hidden="true"
        ></div>

        <span
            class="absolute top-4 left-4 z-10 rounded-lg border border-border bg-header-glass px-3 py-2 text-xs tracking-widest text-text-body sm:top-6 sm:left-6"
        >
            КАРТА КАФЕ
        </span>

        <a
            href="https://yandex.ru/maps/org/mechta_izobiliya/230357977461/"
            target="_blank"
            rel="noopener noreferrer"
            class="absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-xl text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
            aria-label="Открыть кафе «Мечта изобилия» в Яндекс Картах, в новой вкладке"
        >
            <span
                class="relative mx-auto flex size-14 items-center justify-center"
                aria-hidden="true"
            >
                <span
                    class="pointer-events-none absolute -inset-4 animate-pulse rounded-full bg-pink/25 blur-xl [animation-duration:3s] motion-reduce:animate-none"
                ></span>

                <span
                    class="pointer-events-none absolute -inset-3 animate-ping rounded-full border border-pink/50 bg-pink/10 [animation-duration:3s] motion-reduce:animate-none"
                ></span>

                <span
                    class="pointer-events-none absolute -inset-3 animate-ping rounded-full border border-pink/50 bg-pink/10 [animation-delay:-1.5s] [animation-duration:3s] motion-reduce:animate-none"
                ></span>

                <span
                    class="relative z-10 flex size-full -rotate-45 items-center justify-center rounded-full rounded-bl-md bg-pink text-2xl font-bold text-on-accent shadow-xl shadow-pink/30"
                >
                    <span class="rotate-45">М</span>
                </span>
            </span>

            <span
                class="relative z-10 mt-5 block rounded-xl border border-border-accent bg-header-glass px-4 py-3 text-xs whitespace-nowrap text-pink-soft backdrop-blur-sm sm:text-sm"
            >
                Мечта изобилия
            </span>
        </a>

        <span
            class="absolute right-4 bottom-4 left-4 z-10 rounded-lg bg-header-glass px-3 py-2 text-xs text-text-muted sm:right-6 sm:bottom-6 sm:left-6"
        >
            Маршрут в Яндекс Картах
        </span>
    </div>
</template>
