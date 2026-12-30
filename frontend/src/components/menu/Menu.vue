<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';

import { storeToRefs } from 'pinia';

import MainContainer from '@ui/MainContainer.vue';
import SectionHeading from '@ui/SectionHeading.vue';
import BaseButton from '@ui/BaseButton.vue';
import BaseText from '@ui/BaseText.vue';

import MenuCard from './MenuCard.vue';
import MenuCardSkeleton from './MenuCardSkeleton.vue';
import MenuHeight from './MenuHeight.vue';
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
    pendingCards,
    productsError,
    categoriesError,
    hasMore,
} = storeToRefs(catalogStore);

const category = computed(() => selectedCategoryId.value ?? 'all');

const track = ref(null);
const atStart = ref(true);
const atEnd = ref(false);

const reducedMotion = useMotionPreference();

let resizeObserver = null;

const availableCategories = filters;
const visibleItems = menuItems;
const visibleCount = computed(() => visibleItems.value.length);
const canLoadMore = hasMore;
// Keep each position mounted when its placeholder turns into a product.
const cardSlots = computed(() => [
    ...visibleItems.value,
    ...Array(pendingCards.value ?? 0).fill(null),
]);

function measure() {
    const element = track.value;

    if (!element) return;

    atStart.value = element.scrollLeft <= 1;

    atEnd.value = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
}

async function scroll(direction) {
    const element = track.value;

    if (!element || isProductsLoading.value) return;

    if (direction > 0 && atEnd.value && canLoadMore.value) {
        const result = await catalogStore.loadMore();
        if (!result || element !== track.value) return;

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

function handleCategory(categoryId) {
    if (category.value === categoryId) return;
    catalogStore.selectCategory(categoryId === 'all' ? null : categoryId);
}

function retirePanel(panel) {
    // The old panel stays visible only during the short crossfade.
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    for (const element of panel.querySelectorAll('[id]')) element.removeAttribute('id');
}

function handleSelect(item) {
    emit('select', item);
}

async function loadCatalog() {
    const success = await catalogStore.initialize({
        force: true,
    });

    if (success) {
        // A partial page cannot supply counts for the remaining categories.
        if (canLoadMore.value && category.value === 'all') catalogStore.loadFullMenu();
        await resetTrack();
    }
}

watch([visibleItems, isProductsLoading], measure, { flush: 'post' });

function observeTrack() {
    resizeObserver?.disconnect();
    if (track.value) resizeObserver?.observe(track.value);
    measure();
}

watch(track, observeTrack, { flush: 'post' });

onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') resizeObserver = new ResizeObserver(measure);
    observeTrack();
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
                        class="menu-filter min-h-11 cursor-pointer rounded-full border border-border px-4 py-2 text-sm text-text-muted transition-colors hover:border-pink aria-pressed:border-pink aria-pressed:bg-pink aria-pressed:text-on-accent motion-reduce:transition-none"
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
                        :disabled="atStart || isProductsLoading"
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

            <span v-if="!isProductsLoading" class="sr-only" role="status">
                Показано позиций: {{ visibleCount }}
            </span>

            <p v-if="isProductsLoading" class="sr-only" role="status">Загрузка меню…</p>

            <MenuHeight data-reveal>
                <Transition name="menu-swap" @before-leave="retirePanel">
                    <div :key="category">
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
                            v-if="!visibleCount && !productsError && pendingCards === 0"
                            class="menu-message rounded-2xl border border-dashed border-border p-10 text-center"
                            role="status"
                        >
                            <p class="text-sm text-text-muted">
                                В этой категории пока нет товаров.
                            </p>
                        </div>

                        <div
                            v-if="pendingCards === null"
                            class="menu-progress"
                            aria-hidden="true"
                        />

                        <ul
                            id="menu-track"
                            ref="track"
                            class="flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto overscroll-x-contain px-1 motion-safe:scroll-smooth sm:gap-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                            :class="(visibleCount || pendingCards) && 'pt-2 pb-6'"
                            aria-label="Карточки меню"
                            :aria-busy="isProductsLoading"
                            :tabindex="visibleCount ? 0 : -1"
                            @scroll.passive="measure"
                            @keydown.left.prevent="scroll(-1)"
                            @keydown.right.prevent="scroll(1)"
                        >
                            <li
                                v-for="(item, index) in cardSlots"
                                :key="index"
                                class="relative w-64 max-w-full shrink-0 snap-start sm:w-72 lg:w-64 xl:w-72"
                                :aria-hidden="item ? undefined : 'true'"
                                :style="{ '--delay': Math.min(index, 5) * 32 + 'ms' }"
                            >
                                <Transition name="menu-slot">
                                    <MenuCard
                                        v-if="item"
                                        :key="item.id"
                                        class="menu-item"
                                        :item="item"
                                        @select="handleSelect"
                                    />
                                    <MenuCardSkeleton v-else class="menu-placeholder" />
                                </Transition>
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
                    </div>
                </Transition>
            </MenuHeight>

            <div class="mt-4" data-reveal>
                <BaseText size="caption" tone="muted" class="mb-3">
                    Каждому дню — свой любимый вкус.
                </BaseText>

                <FullMenu />
            </div>
        </MainContainer>
    </section>
</template>

<style scoped>
.menu-swap-leave-active {
    position: absolute;
    inset: 0 0 auto;
    pointer-events: none;
    transition:
        opacity 145ms ease-out,
        transform 180ms ease-out;
}

.menu-swap-leave-to {
    opacity: 0;
    transform: translateY(-5px);
}

.menu-progress {
    padding-block: 3rem;
}
.menu-progress::after {
    content: '';
    display: block;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--color-pink), transparent) 50% / 42% 100%
        no-repeat;
}

@media (prefers-reduced-motion: no-preference) {
    .menu-slot-leave-active {
        position: absolute;
        inset: 0;
        width: 100%;
        pointer-events: none;
        transition: opacity 210ms ease-out;
    }
    .menu-slot-leave-to {
        opacity: 0;
    }
    .menu-progress::after {
        animation: menu-progress 1.15s ease-in-out infinite alternate;
    }
    .menu-filter {
        transition:
            color 190ms,
            background-color 200ms,
            border-color 200ms,
            transform 180ms;
    }
    .menu-filter:active {
        transform: scale(0.96);
    }
    .menu-item,
    .menu-message {
        animation: menu-in 330ms cubic-bezier(0.22, 1, 0.36, 1) var(--delay, 0ms) backwards;
    }
    .menu-placeholder:not(.menu-slot-leave-active) {
        transition: opacity 180ms ease-out 100ms;
        @starting-style {
            opacity: 0;
        }
    }
}

@media (prefers-reduced-motion: reduce) {
    .menu-swap-leave-active {
        transition: none;
    }
    .menu-swap-leave-to {
        transform: none;
    }
}

@keyframes menu-in {
    from {
        opacity: 0;
        translate: 0 9px;
    }
}
@keyframes menu-progress {
    from {
        background-position: 0% 50%;
    }
    to {
        background-position: 100% 50%;
    }
}
</style>
