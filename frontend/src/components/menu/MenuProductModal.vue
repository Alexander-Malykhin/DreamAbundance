<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';

import { storeToRefs } from 'pinia';

import { useCatalogStore } from '@/stores/catalog.js';

import MenuProductGallery from './MenuProductGallery.vue';
import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';

const props = defineProps({
    item: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['close']);

const catalogStore = useCatalogStore();

const { currentProduct, isProductLoading, productError } = storeToRefs(catalogStore);

const dialog = ref(null);

let previousOverflow = '';
let previousFocus = null;

const product = computed(() => {
    return currentProduct.value ?? props.item;
});

const images = computed(() => {
    const productImages = product.value.images ?? [];

    if (productImages.length) {
        return [...productImages].sort((a, b) => {
            if (a.isMain !== b.isMain) {
                return Number(b.isMain) - Number(a.isMain);
            }

            return (a.sort ?? 0) - (b.sort ?? 0);
        });
    }

    if (product.value.image) {
        return [
            {
                id: 'preview',
                path: product.value.image,
                isMain: true,
            },
        ];
    }

    return [];
});

const ingredients = computed(() => {
    return product.value.ingredients ?? [];
});

let closing = false;

const handleClose = async () => {
    if (closing) return;
    closing = true;
    const element = dialog.value;
    if (element?.animate && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        const exit = element.animate([{ opacity: 0, transform: 'translateY(10px) scale(.99)' }], {
            duration: 160,
            easing: 'ease-in',
            fill: 'forwards',
        });
        await exit.finished.catch(() => {});
    }
    if (!dialog.value) return;
    dialog.value.close();

    emit('close');
};

const loadProduct = async () => {
    await catalogStore.loadProduct(props.item.id);
};

onMounted(() => {
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    catalogStore.clearCurrentProduct();

    dialog.value?.showModal();

    loadProduct();
});

onBeforeUnmount(() => {
    catalogStore.clearCurrentProduct();

    document.body.style.overflow = previousOverflow;

    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
    }
});
</script>

<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-labelledby="menu-product-title"
            class="fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto border-0 bg-background text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-11/12 sm:max-w-3xl sm:rounded-3xl sm:border sm:border-border sm:bg-surface lg:max-w-5xl"
            @cancel.prevent="handleClose"
            @click.self="handleClose"
        >
            <div class="flex min-h-full min-w-0 flex-col gap-6 p-5 sm:min-h-0 sm:p-8">
                <div class="flex items-center justify-between gap-4">
                    <div
                        class="flex items-center gap-2 text-xs tracking-widest text-mint uppercase"
                    >
                        <span aria-hidden="true">✧</span>

                        {{ product.categoryLabel }}
                    </div>

                    <button
                        type="button"
                        aria-label="Закрыть карточку товара"
                        autofocus
                        class="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border text-text-muted transition-colors hover:border-pink hover:text-pink"
                        @click="handleClose"
                    >
                        <BaseIcon
                            name="close"
                            class="size-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            aria-hidden="true"
                        />
                    </button>
                </div>

                <div class="grid min-w-0 grid-cols-1 items-start gap-6 md:grid-cols-2 md:gap-8">
                    <MenuProductGallery :images="images" :name="product.name" />

                    <div class="flex min-w-0 flex-col gap-6" :aria-busy="isProductLoading">
                        <div class="flex min-w-0 flex-col gap-4">
                            <BaseText size="caption" class="tracking-widest text-pink uppercase">
                                Маленькие радости
                            </BaseText>

                            <BaseHeading
                                id="menu-product-title"
                                as="h2"
                                size="card"
                                class="wrap-break-word text-3xl md:text-4xl"
                            >
                                {{ product.name }}
                            </BaseHeading>

                            <span class="text-3xl font-semibold text-pink">
                                {{ product.price }}
                            </span>
                        </div>

                        <div
                            v-if="
                                isProductLoading &&
                                !product.description &&
                                !product.note &&
                                !ingredients.length
                            "
                            role="status"
                            aria-label="Загрузка информации о товаре"
                            class="flex flex-col gap-3"
                        >
                            <span class="sr-only">Загрузка информации о товаре…</span>
                            <BaseSkeleton v-for="index in 3" :key="index" class="h-4 w-full" />
                        </div>

                        <p v-else-if="isProductLoading" role="status" class="sr-only">
                            Обновление информации о товаре…
                        </p>

                        <div
                            v-if="productError"
                            role="alert"
                            class="flex flex-col gap-3 rounded-xl border border-yellow/20 bg-yellow/5 p-4"
                        >
                            <p class="text-xs leading-relaxed text-text-muted">
                                Не удалось обновить информацию о товаре.
                            </p>

                            <button
                                type="button"
                                class="w-fit cursor-pointer text-xs text-pink underline"
                                @click="loadProduct"
                            >
                                Повторить запрос
                            </button>
                        </div>

                        <template v-if="product.description || product.note || ingredients.length">
                            <div
                                v-if="product.description || product.note"
                                class="flex min-w-0 flex-col gap-3"
                            >
                                <h3 class="text-sm font-semibold text-white">Описание</h3>

                                <p
                                    class="text-sm leading-relaxed wrap-break-word whitespace-pre-line text-text-body"
                                >
                                    {{ product.description || product.note }}
                                </p>
                            </div>

                            <div v-if="ingredients.length" class="flex min-w-0 flex-col gap-3">
                                <h3 class="text-sm font-semibold text-white">Состав</h3>

                                <div class="flex flex-wrap gap-2">
                                    <span
                                        v-for="(ingredient, index) in ingredients"
                                        :key="index"
                                        class="max-w-full rounded-full border border-border bg-background px-3 py-2 text-xs wrap-break-word text-text-muted"
                                    >
                                        {{ ingredient }}
                                    </span>
                                </div>
                            </div>
                        </template>

                        <div class="flex flex-col gap-3 border-t border-border pt-5">
                            <p class="text-sm font-medium text-white">Попробуйте в нашей «Мечте»</p>

                            <p class="text-xs leading-relaxed text-text-muted">
                                Наличие и варианты порций уточняйте в кафе.
                            </p>

                            <button
                                type="button"
                                class="w-full cursor-pointer rounded-xl bg-pink px-5 py-4 text-sm font-semibold text-on-accent transition-colors hover:bg-pink-hover"
                                @click="handleClose"
                            >
                                Продолжить просмотр меню
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </dialog>
    </Teleport>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
    dialog[open] {
        animation: product-in 280ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    dialog[open]::backdrop {
        animation: backdrop-in 220ms ease-out;
    }
}
@keyframes product-in {
    from {
        opacity: 0;
        transform: translateY(14px) scale(0.985);
    }
}
@keyframes backdrop-in {
    from {
        opacity: 0;
    }
}
</style>
