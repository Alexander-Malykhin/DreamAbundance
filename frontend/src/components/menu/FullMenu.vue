<script setup>
import { ref } from 'vue';
import { storeToRefs } from 'pinia';

import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';

import { useCatalogStore } from '@/stores/catalog.js';

const catalogStore = useCatalogStore();

const { fullMenu: groups, isFullMenuLoading, fullMenuError } = storeToRefs(catalogStore);
const expanded = ref(false);

async function handleToggle(event) {
    expanded.value = event.currentTarget.open;

    if (expanded.value) {
        await catalogStore.loadFullMenu();
    }
}
</script>

<template>
    <details @toggle="handleToggle">
        <summary
            class="flex min-h-11 w-fit cursor-pointer list-none items-center justify-between gap-4 border-b border-border-strong text-sm text-pink-soft transition-colors hover:border-pink hover:text-pink motion-reduce:transition-none sm:ml-auto [&::-webkit-details-marker]:hidden"
            :aria-expanded="expanded"
        >
            <span>
                {{ expanded ? 'Свернуть меню' : 'Посмотреть полное меню' }}
            </span>

            <span class="relative size-3 shrink-0" aria-hidden="true">
                <span class="absolute inset-x-0 top-1/2 border-t border-current" />

                <span
                    class="absolute inset-x-0 top-1/2 border-t border-current transition-transform duration-300 motion-reduce:transition-none"
                    :class="expanded ? 'rotate-0' : 'rotate-90'"
                />
            </span>
        </summary>

        <div class="pt-6" :aria-busy="isFullMenuLoading">
            <div
                v-if="isFullMenuLoading && !groups.length"
                class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
                role="status"
                aria-label="Загрузка полного меню"
            >
                <span class="sr-only">Загрузка полного меню…</span>
                <div
                    v-for="index in 4"
                    :key="index"
                    aria-hidden="true"
                    class="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6"
                >
                    <BaseSkeleton class="h-6 w-3/4" />
                    <div v-for="row in 4" :key="row" class="flex justify-between gap-4">
                        <BaseSkeleton class="h-4 w-2/3" />
                        <BaseSkeleton class="h-4 w-10" />
                    </div>
                </div>
            </div>

            <div
                v-if="fullMenuError"
                role="alert"
                class="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-8 text-center"
            >
                <p class="text-sm text-text-muted">
                    {{ fullMenuError }}
                </p>

                <button
                    type="button"
                    class="cursor-pointer text-sm text-pink underline"
                    @click="catalogStore.loadFullMenu({ force: true })"
                >
                    Повторить запрос
                </button>
            </div>

            <div
                v-if="!groups.length && !isFullMenuLoading && !fullMenuError"
                class="rounded-2xl border border-border bg-surface p-8 text-center"
            >
                <p class="text-sm text-text-muted">Меню пока не заполнено.</p>
            </div>

            <div
                v-if="groups.length"
                class="grid grid-cols-1 gap-8 rounded-2xl border border-border-subtle bg-surface p-6 sm:grid-cols-2 lg:grid-cols-4 lg:p-8"
            >
                <section
                    v-for="(group, index) in groups"
                    :key="group.id"
                    :aria-labelledby="`full-menu-${index}`"
                >
                    <BaseHeading
                        :id="`full-menu-${index}`"
                        as="h3"
                        size="card"
                        class="mb-5 text-pink"
                    >
                        {{ group.title }}
                    </BaseHeading>

                    <dl>
                        <div
                            v-for="item in group.items"
                            :key="item.id"
                            class="flex justify-between gap-4 border-b border-border-subtle py-2 text-sm leading-normal"
                        >
                            <dt class="min-w-0 wrap-break-word">
                                {{ item.name }}
                            </dt>

                            <dd class="shrink-0 whitespace-nowrap text-text-soft">
                                {{ item.price }}
                            </dd>
                        </div>
                    </dl>
                </section>

                <BaseText size="caption" class="col-span-full">
                    Наличие, состав и варианты порций уточняйте в кафе.
                </BaseText>
            </div>
        </div>
    </details>
</template>
