<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import BaseIcon from '@ui/BaseIcon.vue';
import CustomDesserts from '@components/custom/CustomDesserts.vue';
import Meeting from '@components/meeting/Meeting.vue';
import FooterContacts from '@components/footer/FooterContacts.vue';
import About from '@components/about/About.vue';
import logo from '@assets/logo/logo.webp';
import neon from '@assets/about/cafe-neon-square.webp';
import cakes from '@assets/desserts/cakes-640.webp';
import MobileIcon from './MobileIcon.vue';
import ProductArt from './ProductArt.vue';
import ProductDialog from './ProductDialog.vue';
import { useMenu } from './catalog.js';
import { usePhone } from './native.js';

const tabs = { menu: 'Меню', favorites: 'Избранное', custom: 'Торты', contacts: 'Кафе' };
const page = ref('menu');
const category = ref(null);
const selected = ref(null);
const searching = ref(false);
const input = ref(null);
const query = ref('');
const { items, saved, failed, refreshing, refresh } = useMenu();
const {
    online,
    typing,
    favorites,
    toggleFavorite,
    tap,
    openLink,
    message,
    pushAvailable,
    pushEnabled,
    togglePush,
} = usePhone({ goBack, refresh, goHome: () => navigate('menu') });

const categories = computed(
    () => new Map(items.value.map((item) => [item.categoryId, item.categoryLabel])),
);
const filtered = computed(() => {
    const term = query.value.toLowerCase().trim();
    return items.value.filter((item) => {
        if (page.value === 'favorites' && !favorites.value.includes(item.id)) return false;
        if (category.value && item.categoryId !== category.value) return false;
        return [item.name, item.categoryLabel, ...item.ingredients].some((text) =>
            text.toLowerCase().includes(term),
        );
    });
});

watch(categories, (groups) => {
    if (!groups.has(category.value)) category.value = null;
});

function toggleSearch() {
    searching.value = !searching.value;
    query.value = '';
    if (searching.value) nextTick(() => input.value?.focus());
}

function navigate(tab) {
    selected.value = null;
    page.value = tab;
    category.value = null;
    if (searching.value) toggleSearch();
    window.scrollTo(0, 0);
}

function goBack() {
    if (selected.value) selected.value = null;
    else if (searching.value) toggleSearch();
    else if (page.value !== 'menu') navigate('menu');
    else if (category.value) category.value = null;
    else if (window.scrollY > 0) window.scrollTo(0, 0);
    else return false;
    return true;
}

function handleLink(event) {
    const href = event.target.closest('a')?.getAttribute('href');
    if (href === '#contacts') {
        event.preventDefault();
        navigate('contacts');
    } else openLink(event);
}
</script>

<template>
    <div class="app-shell" @click="handleLink">
        <header class="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4">
            <button aria-label="Перейти в меню" @click="navigate('menu')">
                <img :src="logo" width="48" height="48" alt="" class="rounded-full" />
            </button>
            <div class="flex-1">
                <h1 class="text-lg font-bold tracking-tight">Мечта изобилия</h1>
                <button
                    class="address block text-left text-xs text-text-body"
                    @click="navigate('contacts')"
                >
                    Изобильный · Колхозная,&nbsp;1К
                </button>
            </div>
            <button
                v-if="page === 'menu' || page === 'favorites'"
                :aria-label="searching ? 'Закрыть поиск' : 'Поиск по меню'"
                class="grid size-11 shrink-0 place-items-center rounded-full bg-surface-raised"
                @click="toggleSearch"
            >
                <BaseIcon :name="searching ? 'close' : 'search'" class="size-5" />
            </button>
        </header>
        <p
            v-if="!online"
            class="bg-surface-raised p-2 text-center text-xs text-mango"
            role="status"
        >
            Нет подключения к интернету
        </p>

        <main class="mx-auto max-w-3xl">
            <section v-if="page === 'menu' || page === 'favorites'" class="px-5">
                <img
                    v-if="page === 'menu' && !searching"
                    :src="neon"
                    alt="Бабл ти у вывески «Ни в чём себе не отказывай»"
                    class="hero-photo"
                    fetchpriority="high"
                />
                <h2 class="my-5 text-3xl font-bold tracking-tight">{{ tabs[page] }}</h2>
                <input
                    v-if="searching"
                    ref="input"
                    v-model="query"
                    type="search"
                    enterkeyhint="search"
                    class="mb-4 w-full rounded-2xl border border-border bg-surface px-4 py-3"
                    aria-label="Поиск"
                    placeholder="Напиток, десерт или ингредиент"
                    @keydown.esc="toggleSearch"
                    @keydown.enter="input.blur()"
                />

                <div
                    v-if="page === 'menu' && categories.size > 1"
                    class="filters"
                    role="group"
                    aria-label="Категории"
                >
                    <button :aria-pressed="!category" @click="category = null">Всё меню</button>
                    <button
                        v-for="[id, label] in categories"
                        :key="id"
                        :aria-pressed="category === id"
                        @click="category = id"
                    >
                        {{ label }}
                    </button>
                </div>
                <p v-if="failed" role="status" class="mb-3 text-sm text-mango">
                    Не удалось обновить меню.
                    <button class="min-h-11 underline" :disabled="refreshing" @click="refresh">
                        Повторить
                    </button>
                </p>
                <ul v-if="filtered.length" class="grid gap-3">
                    <li v-for="item in filtered" :key="item.id" class="product">
                        <button
                            class="flex min-w-0 flex-1 items-center gap-4 text-left"
                            @click="selected = item"
                        >
                            <ProductArt :item="item" class="w-[30%] max-w-28 shrink-0" />
                            <span class="min-w-0">
                                <span class="block text-xs font-semibold text-mint">{{
                                    item.categoryLabel
                                }}</span>
                                <span class="mt-1 block font-bold wrap-anywhere">{{
                                    item.name
                                }}</span>
                                <span class="mt-2 block text-lg font-bold text-pink">{{
                                    item.price
                                }}</span>
                            </span>
                        </button>
                        <button
                            class="grid size-11 shrink-0 place-items-center self-start rounded-full aria-pressed:text-pink"
                            :aria-label="'Избранное — ' + item.name"
                            :aria-pressed="favorites.includes(item.id)"
                            @click="toggleFavorite(item.id)"
                        >
                            <MobileIcon
                                name="favorites"
                                :filled="favorites.includes(item.id)"
                                class="size-6"
                            />
                        </button>
                    </li>
                </ul>
                <div
                    v-else
                    class="grid justify-items-center gap-4 rounded-2xl bg-surface px-6 py-10 text-center"
                >
                    <MobileIcon :name="page" class="size-10 text-pink" />
                    <p v-if="query.trim()">По вашему запросу ничего не нашлось.</p>
                    <p v-else-if="page === 'favorites'">
                        Нажмите на сердечко в меню, чтобы сохранить любимые позиции.
                    </p>
                    <p v-else>В меню пока нет позиций.</p>
                    <button
                        v-if="page === 'favorites' || searching"
                        class="action"
                        @click="navigate('menu')"
                    >
                        К меню
                    </button>
                </div>
                <p
                    v-if="saved && filtered.length"
                    class="mt-3 text-xs leading-relaxed text-text-muted"
                >
                    Сохранённое меню. Цены и наличие уточняйте в кафе.
                </p>
                <button
                    v-if="page === 'menu' && !searching"
                    class="dessert"
                    @click="navigate('custom')"
                >
                    <span class="relative z-10 text-left">
                        <span class="block text-lg font-bold">Торт на заказ</span>
                        <span class="mt-2 inline-flex items-center gap-1 text-sm text-pink-soft"
                            >Как заказать <BaseIcon name="chevron-right" class="size-4"
                        /></span>
                    </span>
                    <img
                        :src="cakes"
                        alt=""
                        class="absolute -right-2 -bottom-1 w-[49%] max-w-44 -rotate-6"
                    />
                </button>
            </section>

            <CustomDesserts v-else-if="page === 'custom'" />

            <template v-else>
                <div class="px-5 pt-4 pb-5">
                    <FooterContacts />
                    <button
                        v-if="pushAvailable"
                        class="action mt-5"
                        :aria-pressed="pushEnabled"
                        @click="togglePush"
                    >
                        {{ pushEnabled ? 'Выключить уведомления' : 'Включить уведомления' }}
                    </button>
                </div>
                <Meeting />
                <About />
            </template>
        </main>

        <nav v-if="!typing" class="bottom-nav" aria-label="Разделы приложения">
            <button
                v-for="(label, name) in tabs"
                :key="name"
                :aria-current="page === name ? 'page' : undefined"
                @click="
                    tap();
                    navigate(name);
                "
            >
                <MobileIcon :name="name" class="size-6" />
                {{ label }}
            </button>
        </nav>

        <ProductDialog
            v-if="selected"
            :item="selected"
            :favorite="favorites.includes(selected.id)"
            @favorite="toggleFavorite(selected.id)"
            @close="selected = null"
        />
        <p
            v-if="message"
            role="status"
            class="fixed inset-x-5 bottom-24 z-50 mx-auto max-w-md rounded-xl border border-border bg-surface-raised p-4 text-sm shadow-lg"
        >
            {{ message }}
        </p>
    </div>
</template>
