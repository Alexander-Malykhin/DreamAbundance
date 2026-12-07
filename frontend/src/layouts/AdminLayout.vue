<script setup>
import { ref, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import AdminHeader from '@/components/admin/AdminHeader.vue';
import AdminSidebar from '@/components/admin/AdminSidebar.vue';

const route = useRoute();
const isMenuOpen = ref(false);

watch(
    () => route.fullPath,
    () => {
        isMenuOpen.value = false;
    },
);
</script>

<template>
    <div class="flex min-h-dvh bg-background" @keydown.esc="isMenuOpen = false">
        <Transition
            enter-active-class="transition-opacity duration-300 ease-in-out"
            leave-active-class="transition-opacity duration-300 ease-in-out"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <button
                v-if="isMenuOpen"
                type="button"
                aria-label="Закрыть меню"
                class="fixed inset-0 z-40 bg-black/60 md:hidden"
                @click="isMenuOpen = false"
            />
        </Transition>

        <AdminSidebar :is-open="isMenuOpen" @close-menu="isMenuOpen = false" />

        <div class="flex min-w-0 flex-1 flex-col">
            <AdminHeader :is-menu-open="isMenuOpen" @open-menu="isMenuOpen = true" />

            <main class="min-w-0 flex-1 p-4 sm:p-6 xl:p-8">
                <RouterView />
            </main>
        </div>
    </div>
</template>
