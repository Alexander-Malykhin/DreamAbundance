<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import MainContainer from '@ui/MainContainer.vue';
import BaseButton from '@ui/BaseButton.vue';
import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import HeroProductImage from './HeroProductImage.vue';
import { useCatalogStore } from '@/stores/catalog.js';
import { useMotionPreference } from '@/composables/useMotionPreference';

const catalog = useCatalogStore();
const items = computed(() => catalog.heroItems);
const drinkCount = computed(() => items.value.length);
const selectedId = ref(null);
const selected = computed(() =>
    Math.max(
        0,
        items.value.findIndex((item) => item.id === selectedId.value),
    ),
);
const activeProduct = computed(() => items.value[selected.value] ?? null);
const accentClasses = {
    pink: 'text-pink',
    mint: 'text-mint',
    mango: 'text-mango',
    coffee: 'text-coffee',
};
const accentClass = computed(() => accentClasses[activeProduct.value?.accent] ?? 'text-pink');
const autoplay = ref(false);
const visible = ref(true);
const options = ref(null);
const reducedMotion = useMotionPreference();
let timer;
let gesture = null;

function pointerDown(event) {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture?.(event.pointerId);
}

function pointerUp(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (drinkCount.value > 1 && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        select((selected.value + (dx < 0 ? 1 : -1) + drinkCount.value) % drinkCount.value);
    }
}

function restart() {
    clearInterval(timer);
    if (drinkCount.value > 1 && autoplay.value && visible.value && !reducedMotion.value) {
        timer = setInterval(() => {
            selectedId.value = items.value[(selected.value + 1) % drinkCount.value].id;
        }, 5500);
    }
}

function select(index) {
    if (!Number.isInteger(index) || index < 0 || index >= drinkCount.value) return;
    autoplay.value = false;
    selectedId.value = items.value[index].id;
    restart();
}

defineExpose({ select });

async function navigate(event, index) {
    const offsets = {
        ArrowRight: 1,
        ArrowLeft: -1,
        Home: -index,
        End: drinkCount.value - 1 - index,
    };
    if (!drinkCount.value || !(event.key in offsets)) return;
    event.preventDefault();
    select((index + offsets[event.key] + drinkCount.value) % drinkCount.value);
    await nextTick();
    options.value?.querySelectorAll('[role="tab"]')[selected.value]?.focus();
}

function visibility() {
    visible.value = !document.hidden;
}

watch(items, (products) => {
    if (!products.some((product) => product.id === selectedId.value)) {
        selectedId.value = products[0]?.id ?? null;
    }
    if (products.length < 2) autoplay.value = false;
});
watch([autoplay, visible, reducedMotion, drinkCount], restart);
watch(reducedMotion, (value) => {
    if (value) autoplay.value = false;
});

onMounted(() => {
    visibility();
    document.addEventListener('visibilitychange', visibility);
});

onBeforeUnmount(() => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', visibility);
});
</script>

<template>
    <section
        id="home"
        class="relative isolate overflow-clip pt-20 lg:pt-24"
        aria-labelledby="hero-title"
    >
        <div
            class="pointer-events-none absolute inset-x-0 top-1/3 -z-10 text-center text-9xl font-bold tracking-widest text-text/5 sm:scale-150 xl:scale-200"
            aria-hidden="true"
        >
            МЕЧТА
        </div>

        <MainContainer
            class="grid grid-cols-1 items-center gap-8 pb-10 pt-10 md:grid-cols-2 md:gap-10 lg:grid-cols-12 lg:gap-6 lg:py-16 xl:gap-8 xl:py-20"
        >
            <div class="relative z-10 min-w-0 lg:col-span-4">
                <BaseText size="eyebrow" tone="mint" class="mb-5">
                    Твоё место для маленьких радостей
                </BaseText>
                <BaseHeading id="hero-title" as="h1" size="hero">
                    <span class="block">Ни в чём</span>
                    <span class="block">себе не</span>
                    <span class="block text-pink">отказывай.</span>
                    <span class="sr-only"> Кафе «Мечта изобилия» в Изобильном</span>
                </BaseHeading>
                <BaseText class="mt-6 max-w-sm">
                    Кофе, бабл ти и десерты.<br />Для встреч, пауз и хорошего настроения.
                </BaseText>
                <BaseButton href="#menu" class="mt-6">Попробовать мечту</BaseButton>
                <BaseText size="caption" tone="muted" class="mt-5 hidden sm:block">
                    Выбери вкус. Поймай своё настроение.
                </BaseText>
            </div>

            <div
                class="hero-stage relative mx-auto aspect-square w-full min-w-0 max-w-xl touch-pan-y select-none lg:col-span-5"
                :class="accentClass"
                role="group"
                aria-label="Товары: проведите влево или вправо"
                @pointerdown="pointerDown"
                @pointerup="pointerUp"
                @pointercancel="gesture = null"
            >
                <div
                    class="pointer-events-none absolute inset-8 rounded-full bg-current opacity-10 blur-3xl motion-safe:animate-pulse"
                    aria-hidden="true"
                />
                <div
                    class="pointer-events-none absolute inset-10 -rotate-12 scale-x-90 rounded-full border border-current opacity-40"
                    aria-hidden="true"
                />
                <div
                    class="pointer-events-none absolute inset-x-4 bottom-8 h-16 -rotate-6 rounded-full border border-mint/20"
                    aria-hidden="true"
                />
                <div
                    class="pointer-events-none absolute inset-x-12 bottom-4 h-10 rounded-full bg-current opacity-10 blur-xl"
                    :class="{ 'drink-shadow': activeProduct?.image }"
                    aria-hidden="true"
                />
                <span
                    class="pointer-events-none absolute right-8 top-6 text-2xl motion-safe:animate-pulse"
                    aria-hidden="true"
                    >✦</span
                >
                <span
                    class="pointer-events-none absolute bottom-16 left-4 text-3xl motion-safe:animate-pulse"
                    aria-hidden="true"
                    >✧</span
                >

                <Transition
                    :css="!reducedMotion"
                    enter-active-class="transition duration-700 ease-out"
                    enter-from-class="translate-x-8 translate-y-4 rotate-12 scale-90 opacity-0 blur-sm"
                    enter-to-class="translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100 blur-none"
                    leave-active-class="transition duration-500 ease-in"
                    leave-from-class="translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100 blur-none"
                    leave-to-class="-translate-x-8 -translate-y-4 -rotate-12 scale-90 opacity-0 blur-sm"
                >
                    <div
                        :key="activeProduct?.id ?? 'empty'"
                        class="pointer-events-none absolute inset-0 flex items-center justify-center p-8 sm:p-12"
                    >
                        <HeroProductImage :item="activeProduct" class="size-full drop-shadow-2xl" />
                    </div>
                </Transition>

                <span
                    class="pointer-events-none absolute bottom-0 left-1/2 hidden -translate-x-1/2 items-center gap-3 whitespace-nowrap text-xs tracking-widest text-text-muted lg:flex"
                    aria-hidden="true"
                >
                    <span class="h-px w-6 bg-current" />ЗАХОЧЕТСЯ ЕЩЁ
                </span>
            </div>

            <div class="relative z-10 mx-auto w-full min-w-0 max-w-xl md:col-span-2 lg:col-span-3">
                <BaseText size="eyebrow" tone="mint" class="mb-4 hidden lg:block">
                    Настроение на сегодня
                </BaseText>
                <div
                    v-if="activeProduct"
                    id="drink-panel"
                    role="tabpanel"
                    :aria-labelledby="'drink-tab-' + selected"
                    :aria-live="autoplay ? 'off' : 'polite'"
                    aria-atomic="true"
                    tabindex="0"
                >
                    <BaseText size="caption" tone="muted" class="mb-2">
                        {{ activeProduct.categoryLabel }}
                    </BaseText>
                    <BaseHeading size="drink" class="wrap-break-word">
                        {{ activeProduct.name }}
                    </BaseHeading>
                    <BaseText class="mt-4 line-clamp-4 lg:min-h-20">
                        {{ activeProduct.description }}
                    </BaseText>
                    <a
                        href="#menu"
                        class="mt-4 inline-flex min-h-11 items-center text-lg font-semibold"
                        :class="accentClass"
                    >
                        {{ activeProduct.price }}
                    </a>
                </div>
                <div v-else role="status" class="space-y-3">
                    <BaseHeading size="drink">{{
                        catalog.isLoading ? 'Загружаем меню' : 'Мечта изобилия'
                    }}</BaseHeading>
                    <BaseText>{{
                        catalog.isLoading
                            ? 'Подбираем вкусы для тебя.'
                            : catalog.productsError
                              ? 'Меню временно недоступно.'
                              : 'Скоро здесь появятся любимые вкусы.'
                    }}</BaseText>
                </div>

                <div
                    v-if="items.length"
                    ref="options"
                    role="tablist"
                    aria-label="Выбрать товар"
                    class="mt-6 grid grid-cols-4 gap-2"
                >
                    <button
                        v-for="(item, index) in items"
                        :id="'drink-tab-' + index"
                        :key="item.id"
                        type="button"
                        role="tab"
                        :aria-label="'Выбрать ' + item.name"
                        :aria-selected="selected === index"
                        aria-controls="drink-panel"
                        :tabindex="selected === index ? 0 : -1"
                        class="drink-option flex min-w-0 flex-col items-center rounded-xl border border-border-subtle px-1 pb-3 pt-2 transition duration-300 hover:-translate-y-1 hover:border-border aria-selected:-translate-y-1 aria-selected:border-pink aria-selected:bg-pink/10 motion-reduce:transform-none motion-reduce:transition-none"
                        @click="select(index)"
                        @keydown="navigate($event, index)"
                    >
                        <HeroProductImage
                            :item="item"
                            decorative
                            class="aspect-square w-16 max-w-full"
                        />
                        <span class="line-clamp-2 text-xs text-text-body wrap-break-word">{{
                            item.name
                        }}</span>
                    </button>
                </div>

                <div
                    v-if="items.length"
                    class="mt-3 flex items-center justify-between gap-2 text-xs text-text-muted"
                >
                    <span>Нажми на свой вкус</span>
                    <button
                        type="button"
                        class="inline-flex min-h-11 items-center gap-2 text-text-body transition-colors hover:text-pink disabled:cursor-not-allowed disabled:opacity-40"
                        :aria-pressed="autoplay"
                        :disabled="reducedMotion || drinkCount < 2"
                        :aria-label="autoplay ? 'Остановить автопоказ' : 'Включить автопоказ'"
                        @click="autoplay = !autoplay"
                    >
                        <span aria-hidden="true">{{ autoplay ? 'Ⅱ' : '▷' }}</span>Автопоказ
                    </button>
                </div>
            </div>
        </MainContainer>

        <MainContainer
            class="flex min-h-16 items-center justify-between gap-4 border-t border-border py-3 text-xs tracking-widest text-text-muted sm:min-h-20"
        >
            <span class="hidden sm:inline">СЛАДКОЕ — ЭТО СОСТОЯНИЕ ДУШИ</span>
            <a
                href="#menu"
                class="flex min-h-11 items-center gap-3 tracking-normal transition-colors hover:text-pink"
            >
                <span
                    class="relative flex h-6 w-4 justify-center rounded-full border border-border-strong pt-1"
                    aria-hidden="true"
                >
                    <span class="h-1 w-0.5 rounded-full bg-pink motion-safe:animate-bounce" />
                </span>
                Листай, здесь вкусно
            </a>
            <span class="whitespace-nowrap"
                ><b class="font-normal text-text">{{
                    String(drinkCount ? selected + 1 : 0).padStart(2, '0')
                }}</b>
                / {{ String(drinkCount).padStart(2, '0') }}</span
            >
        </MainContainer>
    </section>
</template>

<style scoped>
.hero-stage {
    --drink-cycle: 4.6s;
}

@media (prefers-reduced-motion: no-preference) {
    .drink-shadow {
        animation: shadow var(--drink-cycle) ease-in-out infinite;
    }
}

@keyframes shadow {
    0%,
    100% {
        scale: 1;
        opacity: 0.14;
    }
    50% {
        scale: 0.82;
        opacity: 0.07;
    }
}
</style>
