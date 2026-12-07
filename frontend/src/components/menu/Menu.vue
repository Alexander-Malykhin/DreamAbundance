<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';

import { storeToRefs } from 'pinia';

import MainContainer from '@ui/MainContainer.vue';
import SectionHeading from '@ui/SectionHeading.vue';
import BaseButton from '@ui/BaseButton.vue';
import BaseText from '@ui/BaseText.vue';

import MenuCard from './MenuCard.vue';
import MenuCardSkeleton from './MenuCardSkeleton.vue';
import FullMenu from './FullMenu.vue';

import { useCatalogStore } from '@/stores/catalog.js';
import { useMotionPreference } from '@/composables/useMotionPreference.js';

const emit = defineEmits(['select']);

const catalogStore = useCatalogStore();

const {
    filters,
    menuItems,
    selectedCategoryId,
    isProductsLoading,
    productsError,
    categoriesError,
    hasMore,
} = storeToRefs(catalogStore);

const category = ref('all');

const track = ref(null);
const atStart = ref(true);
const atEnd = ref(false);

const reducedMotion = useMotionPreference();

let resizeObserver = null;

const availableCategories = filters;
const visibleItems = menuItems;
const visibleCount = computed(() => visibleItems.value.length);
const canLoadMore = hasMore;

function measure() {
    const element = track.value;

    if (!element) return;

    atStart.value = element.scrollLeft <= 1;

    atEnd.value = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
}

async function scroll(direction) {
    const element = track.value;

    if (!element) return;

    if (direction > 0 && atEnd.value && canLoadMore.value) {
        await catalogStore.loadMore();

        await nextTick();
    }

    const [first, second] = element.children;

    const step = (first && second && second.offsetLeft - first.offsetLeft) || element.clientWidth;

    element.scrollBy({
        left: direction * step,
        behavior: reducedMotion.value ? 'instant' : 'smooth',
    });
}

async function resetTrack() {
    await nextTick();

    track.value?.scrollTo({
        left: 0,
        behavior: 'instant',
    });

    measure();
}

async function handleCategory(categoryId) {
    if (category.value === categoryId) return;

    category.value = categoryId;

    await catalogStore.selectCategory(categoryId === 'all' ? null : categoryId);

    await resetTrack();
}

function handleSelect(item) {
    emit('select', item);
}

async function loadCatalog() {
    const success = await catalogStore.initialize({
        force: true,
    });

    if (success) {
        category.value = selectedCategoryId.value ?? 'all';

        await resetTrack();
    }
}

watch(visibleItems, async () => {
    await nextTick();

    measure();
});

onMounted(() => {
    measure();

    if (typeof ResizeObserver !== 'undefined' && track.value) {
        resizeObserver = new ResizeObserver(measure);

        resizeObserver.observe(track.value);
    }

    loadCatalog();
});

onBeforeUnmount(() => {
    resizeObserver?.disconnect();
});
</script>

<template>
    <section id="menu" class="overflow-clip py-16 md:py-20 xl:py-24" aria-labelledby="menu-title">
        <MainContainer>
            <SectionHeading eyebrow="Меню" title-id="menu-title" data-reveal>
                Что тебе<br />по настроению?

                <template #description>
                    Знакомые любимые вкусы<br />
                    и новые поводы сказать «вау».
                </template>
            </SectionHeading>

            <div
                class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                data-reveal
            >
                <div class="flex flex-wrap gap-2" role="group" aria-label="Категории меню">
                    <button
                        v-for="filter in availableCategories"
                        :key="filter.id"
                        type="button"
                        class="min-h-11 cursor-pointer rounded-full border border-border px-4 py-2 text-sm text-text-muted transition-colors hover:border-pink aria-pressed:border-pink aria-pressed:bg-pink aria-pressed:text-on-accent motion-reduce:transition-none"
                        :aria-pressed="category === filter.id"
                        aria-controls="menu-track"
                        @click="handleCategory(filter.id)"
                    >
                        {{ filter.label }}
                    </button>
                </div>

                <div class="flex shrink-0 justify-end gap-5">
                    <BaseButton
                        theme="text"
                        :disabled="atStart"
                        aria-label="Предыдущие карточки"
                        @click="scroll(-1)"
                    >
                        Назад
                    </BaseButton>

                    <BaseButton
                        theme="text"
                        :disabled="(atEnd && !canLoadMore) || isProductsLoading"
                        aria-label="Следующие карточки"
                        @click="scroll(1)"
                    >
                        Дальше
                    </BaseButton>
                </div>
            </div>

            <div
                v-if="categoriesError"
                class="mb-4 rounded-xl border border-yellow/20 bg-yellow/5 p-4"
                role="status"
            >
                <p class="text-xs text-text-muted">
                    Не удалось обновить категории меню. Попробуйте немного позже.
                </p>

                <button
                    type="button"
                    class="mt-2 cursor-pointer text-xs text-pink underline"
                    @click="loadCatalog"
                >
                    Повторить
                </button>
            </div>

            <span class="sr-only" role="status"> Показано позиций: {{ visibleCount }} </span>

            <p v-if="isProductsLoading" class="sr-only" role="status">Загрузка меню…</p>

            <div
                v-if="productsError"
                role="alert"
                class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-yellow/20 bg-yellow/5 p-4"
            >
                <p class="text-xs text-text-muted">Не удалось обновить меню.</p>

                <button
                    type="button"
                    class="cursor-pointer text-xs text-pink underline"
                    @click="loadCatalog"
                >
                    Повторить запрос
                </button>
            </div>

            <div
                v-if="!visibleItems.length && !isProductsLoading && !productsError"
                class="rounded-2xl border border-dashed border-border p-10 text-center"
            >
                <p class="text-sm text-text-muted">В этой категории пока нет товаров.</p>
            </div>

            <ul
                id="menu-track"
                ref="track"
                class="flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto overscroll-x-contain px-1 pt-2 pb-6 motion-safe:scroll-smooth sm:gap-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                aria-label="Карточки меню"
                :aria-busy="isProductsLoading"
                :tabindex="visibleItems.length ? 0 : -1"
                data-reveal
                @scroll.passive="measure"
                @keydown.left.prevent="scroll(-1)"
                @keydown.right.prevent="scroll(1)"
            >
                <template v-if="isProductsLoading && !visibleItems.length">
                    <li
                        v-for="index in 4"
                        :key="`loading-${index}`"
                        aria-hidden="true"
                        class="w-64 max-w-full shrink-0 snap-start sm:w-72 lg:w-64 xl:w-72"
                    >
                        <MenuCardSkeleton />
                    </li>
                </template>
                <li
                    v-for="item in visibleItems"
                    :key="item.id"
                    class="w-64 max-w-full shrink-0 snap-start sm:w-72 lg:w-64 xl:w-72"
                >
                    <MenuCard :item="item" @select="handleSelect" />
                </li>
            </ul>

            <div v-if="canLoadMore" class="flex justify-center">
                <BaseButton
                    theme="text"
                    :disabled="isProductsLoading"
                    @click="catalogStore.loadMore()"
                >
                    {{ isProductsLoading ? 'Загрузка...' : 'Показать ещё' }}
                </BaseButton>
            </div>

            <div class="mt-4" data-reveal>
                <BaseText size="caption" tone="muted" class="mb-3">
                    Каждому дню — свой любимый вкус.
                </BaseText>

                <FullMenu />
            </div>
        </MainContainer>
    </section>
</template>
