<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { navigation } from '@/data/admin';
import logoIcon from '@assets/logo/logo.svg';

const route = useRoute();
const authStore = useAuthStore();

const { user } = storeToRefs(authStore);

const emit = defineEmits(['open-menu']);

const initials = computed(() => {
    return user.value?.name?.slice(0, 2).toUpperCase() || 'AD';
});

const pageTitle = computed(() => {
    return (
        route.meta.title || navigation.find((item) => item.route === route.name)?.name || 'Обзор'
    );
});

defineProps({
    isMenuOpen: {
        type: Boolean,
        default: false,
    },
});
</script>

<template>
    <header
        class="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4 sm:px-6 xl:px-8"
    >
        <RouterLink to="/admin/dashboard" class="md:hidden">
            <img :src="logoIcon" alt="Мечта изобилия" class="h-9 w-auto object-contain" />
        </RouterLink>

        <div class="hidden items-center gap-2 text-xs text-muted md:flex">
            <span class="text-pink/80">Главная</span>

            <span class="text-pink/80">/</span>

            <span class="text-pink/80">{{ pageTitle }}</span>
        </div>

        <div class="hidden items-center gap-5 md:flex">
            <RouterLink
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center gap-2 text-sm text-muted transition-colors hover:text-pink"
            >
                <span>Открыть сайт</span>

                <BaseIcon
                    name="arrow-up-right"
                    class="size-4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                />
            </RouterLink>

            <RouterLink
                :to="{ name: 'admin-profile' }"
                aria-label="Мой профиль"
                class="flex size-9 shrink-0 items-center justify-center rounded-full bg-pink/15 text-xs font-semibold text-pink transition-colors hover:bg-pink/25"
            >
                {{ initials }}
            </RouterLink>
        </div>

        <button
            type="button"
            aria-label="Открыть меню"
            aria-controls="admin-sidebar"
            :aria-expanded="isMenuOpen"
            class="flex cursor-pointer items-center justify-center rounded-lg p-2 text-muted transition-colors hover:text-pink md:hidden"
            @click="emit('open-menu')"
        >
            <BaseIcon
                name="menu"
                class="size-6"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true"
            />
        </button>
    </header>
</template>
