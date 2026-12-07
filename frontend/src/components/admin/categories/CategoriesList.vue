<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCategoriesStore } from '@/stores/categories.js';
import categoriesIcon from '@assets/admin/categories.svg';
import AdminListSkeleton from '@components/admin/AdminListSkeleton.vue';

const categoriesStore = useCategoriesStore();

const { total, filteredCategories, search, isLoading, error } = storeToRefs(categoriesStore);

const emit = defineEmits(['edit-category', 'delete-category']);

const activeMenuId = ref(null);

const formatDate = (date) => {
    return date ? new Date(date).toLocaleDateString('ru-RU') : '—';
};

const toggleMenu = (id) => {
    activeMenuId.value = activeMenuId.value === id ? null : id;
};

const closeMenu = () => {
    activeMenuId.value = null;
};

const handleEdit = (category) => {
    closeMenu();
    emit('edit-category', category);
};

const handleDelete = (category) => {
    closeMenu();
    emit('delete-category', category);
};
</script>

<template>
    <section
        class="flex min-w-0 flex-col gap-5 md:rounded-2xl md:border md:border-border md:bg-surface md:p-6"
        :aria-busy="isLoading"
        @keydown.esc="closeMenu"
    >
        <div class="hidden items-center justify-between gap-3 md:flex">
            <h2 class="text-lg font-semibold text-white">Все категории</h2>

            <span class="text-xs text-muted"> Всего: {{ total }} </span>
        </div>

        <div class="flex flex-col gap-2">
            <label for="category-search" class="text-sm text-white"> Поиск категории </label>

            <div class="relative">
                <input
                    id="category-search"
                    v-model="search"
                    type="search"
                    placeholder="Название категории"
                    class="w-full rounded-lg border border-border bg-background py-3 pr-12 pl-4 text-sm text-white outline-none transition-colors placeholder:text-muted focus:border-pink"
                    @input="closeMenu"
                />

                <BaseIcon
                    name="search"
                    class="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    aria-hidden="true"
                />
            </div>
        </div>

        <div
            v-if="isLoading && !total"
            class="flex flex-col gap-3"
            role="status"
            aria-label="Загрузка категорий"
        >
            <span class="sr-only">Загрузка категорий…</span>
            <AdminListSkeleton />
        </div>

        <p v-else-if="isLoading" role="status" class="sr-only">Обновление категорий…</p>

        <div v-if="error" class="flex flex-col gap-3" role="alert">
            <p class="text-sm text-red-400">
                {{ error }}
            </p>

            <button
                type="button"
                class="w-fit cursor-pointer text-sm text-pink"
                @click="categoriesStore.loadCategories()"
            >
                Повторить запрос
            </button>
        </div>

        <p
            v-if="!filteredCategories.length && !isLoading && !error"
            class="py-8 text-center text-sm text-muted"
        >
            {{ search.trim() ? 'Категории не найдены' : 'Пока нет категорий' }}
        </p>

        <div v-if="filteredCategories.length" class="flex flex-col">
            <div
                class="hidden grid-cols-[1fr_auto_auto] items-center gap-6 px-4 pb-4 text-xs text-muted xl:grid"
            >
                <span>Название</span>
                <span class="w-24">Создана</span>
                <span class="w-20 text-center">Действия</span>
            </div>

            <div class="flex flex-col gap-3 md:gap-0">
                <article
                    v-for="category in filteredCategories"
                    :key="category.id"
                    class="relative flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:bg-white/5 md:gap-6 md:rounded-none md:border-0 md:border-b"
                    :class="{ 'z-50 md:z-auto': activeMenuId === category.id }"
                >
                    <div class="flex min-w-0 flex-1 items-center gap-3">
                        <img :src="categoriesIcon" alt="" class="size-5 shrink-0 object-contain" />

                        <div class="flex min-w-0 flex-col gap-1">
                            <span class="truncate text-sm font-medium text-white">
                                {{ category.name }}
                            </span>
                        </div>
                    </div>

                    <time
                        :datetime="category.createdAt"
                        class="hidden w-24 shrink-0 text-xs text-muted md:block"
                    >
                        {{ formatDate(category.createdAt) }}
                    </time>

                    <div class="hidden shrink-0 items-center gap-2 md:flex">
                        <button
                            type="button"
                            :aria-label="`Редактировать ${category.name}`"
                            title="Редактировать"
                            class="cursor-pointer rounded-lg p-2 text-muted transition-colors hover:bg-pink/10 hover:text-pink"
                            @click="handleEdit(category)"
                        >
                            <BaseIcon
                                name="edit"
                                class="size-5"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                aria-hidden="true"
                            />
                        </button>

                        <button
                            type="button"
                            :aria-label="`Удалить ${category.name}`"
                            title="Удалить"
                            class="cursor-pointer rounded-lg p-2 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
                            @click="handleDelete(category)"
                        >
                            <BaseIcon
                                name="trash"
                                class="size-5"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                aria-hidden="true"
                            />
                        </button>
                    </div>

                    <div class="relative shrink-0 md:hidden">
                        <button
                            type="button"
                            :aria-label="`Действия с категорией ${category.name}`"
                            :aria-expanded="activeMenuId === category.id"
                            class="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-pink/10 hover:text-pink"
                            :class="{
                                'bg-pink/10 text-pink': activeMenuId === category.id,
                            }"
                            @click="toggleMenu(category.id)"
                        >
                            <BaseIcon
                                name="more-horizontal"
                                class="size-5"
                                fill="currentColor"
                                aria-hidden="true"
                                stroke="none"
                            />
                        </button>

                        <Transition
                            enter-active-class="transition duration-200 ease-out motion-reduce:transition-none"
                            leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
                            enter-from-class="translate-y-2 opacity-0"
                            enter-to-class="translate-y-0 opacity-100"
                            leave-from-class="translate-y-0 opacity-100"
                            leave-to-class="translate-y-2 opacity-0"
                        >
                            <div
                                v-if="activeMenuId === category.id"
                                class="absolute top-full right-0 z-10 mt-2 flex w-48 flex-col gap-1 rounded-xl border border-border bg-surface p-2 shadow-xl"
                            >
                                <button
                                    type="button"
                                    class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-white transition-colors hover:bg-pink/10 hover:text-pink"
                                    @click="handleEdit(category)"
                                >
                                    <BaseIcon
                                        name="edit"
                                        class="size-4 shrink-0"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="1.5"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        aria-hidden="true"
                                    />

                                    Редактировать
                                </button>

                                <button
                                    type="button"
                                    class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-red-400 transition-colors hover:bg-red-500/10"
                                    @click="handleDelete(category)"
                                >
                                    <BaseIcon
                                        name="trash"
                                        class="size-4 shrink-0"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="1.5"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                        aria-hidden="true"
                                    />

                                    Удалить
                                </button>
                            </div>
                        </Transition>
                    </div>
                </article>
            </div>
        </div>

        <p class="hidden text-xs text-muted xl:block">
            Названия категорий должны быть уникальными.
        </p>

        <Teleport to="body">
            <div
                v-if="activeMenuId !== null"
                class="fixed inset-0 z-40 md:hidden"
                aria-hidden="true"
                @click="closeMenu"
            />
        </Teleport>
    </section>
</template>
