<script setup>
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';

import MenuHeight from './MenuHeight.vue';
import BaseHeading from '@ui/BaseHeading.vue';
import BaseText from '@ui/BaseText.vue';
import BaseSkeleton from '@ui/BaseSkeleton.vue';

import { useCatalogStore } from '@/stores/catalog.js';

const catalogStore = useCatalogStore();

const {
    fullMenu: groups,
    categories,
    knownTotals,
    isFullMenuLoading,
    fullMenuError,
} = storeToRefs(catalogStore);
const expanded = ref(false);
const pendingGroups = computed(() =>
    categories.value
        .map(({ id }) => ({ id, count: knownTotals.value[id] }))
        .filter((group) => group.count > 0),
);

async function handleToggle(event) {
    expanded.value = event.currentTarget.open;

    if (expanded.value) {
        await catalogStore.loadFullMenu();
    }
}
</script>

<template>
    <details class="full-menu" @toggle="handleToggle">
        <summary
            class="flex min-h-11 w-fit cursor-pointer list-none items-center justify-between gap-4 border-b border-border-strong text-sm text-pink-soft transition-colors hover:border-pink hover:text-pink motion-reduce:transition-none sm:ml-auto [&::-webkit-details-marker]:hidden"
            :aria-expanded="expanded"
        >
            <span class="min-w-[10.75rem] text-left sm:text-right">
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

        <div class="min-h-0 overflow-clip">
            <MenuHeight>
                <div class="pt-6" :aria-busy="isFullMenuLoading">
                    <div
                        v-if="isFullMenuLoading && !groups.length"
                        role="status"
                        aria-label="Загрузка полного меню"
                        class="menu-grid rounded-2xl border border-border-subtle bg-surface p-6 lg:p-8"
                    >
                        <span :class="pendingGroups.length ? 'sr-only' : 'text-sm text-text-muted'"
                            >Загрузка полного меню…</span
                        >
                        <div v-for="group in pendingGroups" :key="group.id" aria-hidden="true">
                            <BaseSkeleton class="mb-5 h-8 w-1/2" />
                            <div
                                v-for="row in group.count"
                                :key="row"
                                class="flex items-center justify-between gap-4 border-b border-border-subtle py-2.5"
                            >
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
                        class="menu-grid rounded-2xl border border-border-subtle bg-surface p-6 lg:p-8"
                    >
                        <section
                            v-for="(group, index) in groups"
                            :key="group.id"
                            :style="{ '--delay': Math.min(index, 5) * 35 + 'ms' }"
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
            </MenuHeight>
        </div>
    </details>
</template>

<style scoped>
.menu-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: 2rem;
}

@media (prefers-reduced-motion: no-preference) {
    .full-menu::details-content {
        display: grid;
        grid-template-rows: 0fr;
        opacity: 0;
        transition:
            grid-template-rows 380ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 220ms ease,
            content-visibility 380ms allow-discrete;
    }
    .full-menu[open]::details-content {
        grid-template-rows: 1fr;
        opacity: 1;
    }
    .full-menu[open] .menu-grid section {
        animation: menu-group 330ms cubic-bezier(0.22, 1, 0.36, 1) var(--delay, 0ms) backwards;
    }
}
@keyframes menu-group {
    from {
        opacity: 0;
        transform: translateY(8px);
    }
}
</style>
