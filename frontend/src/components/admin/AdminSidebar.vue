<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink, useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { navigation } from '@/data/admin';

import logoIcon from '@assets/logo/logo.svg';
import icon from '@assets/logo/icon.svg';
import BaseText from '@/ui/BaseText.vue';

const router = useRouter();
const authStore = useAuthStore();
const route = useRoute();

const { user } = storeToRefs(authStore);

const initials = computed(() => {
    return user.value?.name?.slice(0, 2).toUpperCase() || 'AD';
});

const handleLogout = () => {
    // Route guards confirm any unsaved form before the session is ended.
    return router.push({ name: 'admin-profile', query: { action: 'logout' } });
};

const isActiveRoute = (name) => {
    if (name === 'admin-products') {
        return ['admin-products', 'admin-product-create', 'admin-product-edit'].includes(
            route.name,
        );
    }

    return route.name === name;
};

defineProps({
    isOpen: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['close-menu']);
</script>

<template>
    <aside
        id="admin-sidebar"
        class="fixed inset-y-0 left-0 z-50 flex h-dvh w-80 max-w-full shrink-0 flex-col gap-8 overflow-y-auto border-r border-border bg-surface p-5 transition-[translate,visibility] duration-300 ease-in-out motion-reduce:transition-none md:visible md:sticky md:top-0 md:z-20 md:w-16 md:translate-x-0 md:p-3 xl:w-60 xl:p-5"
        :class="isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'"
    >
        <div class="flex items-center justify-between md:justify-center xl:justify-start">
            <RouterLink to="/admin/dashboard" @click="emit('close-menu')">
                <img :src="logoIcon" alt="Мечта изобилия" class="h-10 w-auto md:hidden xl:block" />

                <img :src="icon" alt="Мечта изобилия" class="hidden size-9 md:block xl:hidden" />
            </RouterLink>

            <button
                type="button"
                aria-label="Закрыть меню"
                class="cursor-pointer rounded-lg p-2 text-muted transition-colors hover:text-pink md:hidden"
                @click="emit('close-menu')"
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

        <div class="flex flex-col gap-4">
            <span class="text-xs tracking-widest text-muted uppercase md:hidden xl:block">
                Панель управления
            </span>

            <nav class="flex flex-col gap-2">
                <RouterLink
                    v-for="item in navigation"
                    :key="item.route"
                    :to="{ name: item.route }"
                    :aria-label="item.name"
                    :title="item.name"
                    class="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-muted transition-colors hover:bg-pink/10 hover:text-pink md:justify-center xl:justify-start"
                    :class="{
                        'bg-pink/15 text-pink': isActiveRoute(item.route),
                    }"
                    @click="emit('close-menu')"
                >
                    <img :src="item.icon" alt="" class="size-5 shrink-0" />

                    <span class="md:hidden xl:block">
                        {{ item.name }}
                    </span>
                </RouterLink>
            </nav>
        </div>

        <div class="mt-auto flex flex-col gap-5">
            <div class="hidden flex-col gap-2 rounded-xl bg-background p-4 xl:flex">
                <span class="text-sm font-medium text-pink"> Маленькие радости. </span>

                <BaseText size="small"> Большой порядок в меню. </BaseText>
            </div>

            <div class="flex flex-col gap-4 border-t border-border pt-5">
                <RouterLink
                    :to="{ name: 'admin-profile' }"
                    class="flex min-w-0 items-center gap-3 md:justify-center xl:justify-start"
                    aria-label="Мой профиль"
                    @click="emit('close-menu')"
                >
                    <div
                        class="flex size-10 shrink-0 items-center justify-center rounded-full bg-pink/15 text-sm font-semibold text-pink"
                    >
                        {{ initials }}
                    </div>

                    <div class="flex min-w-0 flex-col gap-1 md:hidden xl:flex">
                        <span class="truncate text-sm font-medium text-white">
                            {{ user?.name || 'Администратор' }}
                        </span>

                        <span class="text-xs text-muted"> Мой профиль </span>
                    </div>
                </RouterLink>

                <RouterLink
                    to="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="w-fit rounded-lg border border-border px-5 py-3 text-sm text-white transition-colors hover:border-pink md:hidden"
                >
                    Открыть сайт
                </RouterLink>

                <button
                    type="button"
                    aria-label="Выйти из аккаунта"
                    class="flex cursor-pointer items-center justify-center gap-3 rounded-lg bg-background px-3 py-3 text-sm text-muted transition-colors hover:text-red-400 xl:justify-start"
                    @click="handleLogout"
                >
                    <BaseIcon
                        name="logout"
                        class="size-5 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    />

                    <span class="md:hidden xl:block"> Выйти из аккаунта </span>
                </button>
            </div>
        </div>
    </aside>
</template>
