<script setup>
import BaseIcon from '@ui/BaseIcon.vue';
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.js';
import logoIcon from '@assets/logo/logo.svg';
import cafeNeon from '@assets/about/cafe-neon-square.webp';

const authStore = useAuthStore();
const { isLoading, error, user } = storeToRefs(authStore);
const router = useRouter();

const email = ref('');
const password = ref('');
const showPassword = ref(false);

const handleSubmit = async () => {
    const success = await authStore.login({
        email: email.value.trim(),
        password: password.value,
    });

    if (success) {
        password.value = '';
        showPassword.value = false;

        await router.replace({ name: 'admin-dashboard' });
    }
};
</script>

<template>
    <main class="grid min-h-dvh bg-background lg:h-dvh lg:grid-cols-2 lg:overflow-hidden">
        <aside
            class="flex min-h-0 flex-col gap-6 p-5 md:gap-10 md:px-16 md:pt-10 lg:gap-8 lg:bg-surface lg:p-10 xl:p-12 2xl:p-16"
        >
            <RouterLink to="/" class="w-fit shrink-0 md:mx-auto lg:mx-0">
                <img
                    :src="logoIcon"
                    alt="Мечта изобилия"
                    width="210"
                    height="64"
                    class="h-10 w-auto object-contain"
                />
            </RouterLink>

            <div class="flex min-h-0 flex-col gap-6 lg:flex-1 lg:justify-center">
                <div class="hidden shrink-0 flex-col gap-4 lg:flex">
                    <p class="text-4xl leading-tight font-bold text-white xl:text-5xl">
                        Хороший вкус.
                        <br />
                        Большой порядок.
                    </p>

                    <p class="max-w-xs text-sm leading-relaxed text-muted">
                        Управляйте меню и сохраняйте настроение «Мечты» в каждой детали.
                    </p>
                </div>

                <div
                    class="h-60 min-h-0 overflow-hidden rounded-3xl md:h-44 lg:h-auto lg:max-h-120 lg:flex-1"
                >
                    <img
                        :src="cafeNeon"
                        alt="Атмосфера кафе Мечта изобилия"
                        width="540"
                        height="540"
                        decoding="async"
                        class="size-full object-cover"
                    />
                </div>
            </div>

            <p class="hidden shrink-0 text-xs text-muted lg:block">
                © {{ new Date().getFullYear() }} Мечта изобилия
            </p>
        </aside>

        <section
            class="flex min-h-0 items-start justify-center px-5 pb-12 md:px-10 lg:items-center-safe lg:overflow-y-auto lg:p-10 xl:p-12 2xl:p-16"
            aria-labelledby="login-title"
        >
            <div class="flex w-full max-w-md flex-col gap-6">
                <div class="flex flex-col gap-3 md:gap-5">
                    <span class="text-xs font-medium tracking-widest text-mint uppercase">
                        С возвращением
                    </span>

                    <h1
                        id="login-title"
                        class="text-3xl font-bold tracking-tight text-white md:text-4xl"
                    >
                        Рады видеть вас
                    </h1>

                    <p class="text-sm leading-relaxed text-muted">
                        Войдите, чтобы управлять меню кафе.
                    </p>
                </div>

                <form
                    class="flex flex-col gap-5"
                    :aria-busy="isLoading"
                    @submit.prevent="handleSubmit"
                >
                    <div class="flex flex-col gap-2">
                        <label for="email" class="text-sm font-medium text-white"> Email </label>

                        <input
                            id="email"
                            v-model.trim="email"
                            name="email"
                            type="email"
                            autocomplete="username"
                            placeholder="admin@example.com"
                            required
                            :disabled="isLoading"
                            class="w-full rounded-lg border border-white/10 bg-surface px-4 py-3 text-sm text-white transition-colors outline-none placeholder:text-muted focus:border-pink disabled:opacity-50"
                        />
                    </div>

                    <div class="flex flex-col gap-2">
                        <label for="password" class="text-sm font-medium text-white">
                            Пароль
                        </label>

                        <div class="relative">
                            <input
                                id="password"
                                v-model="password"
                                name="password"
                                :type="showPassword ? 'text' : 'password'"
                                autocomplete="current-password"
                                placeholder="••••••••••"
                                required
                                :disabled="isLoading"
                                class="w-full rounded-lg border border-white/10 bg-surface py-3 pr-12 pl-4 text-sm text-white transition-colors outline-none placeholder:text-muted focus:border-pink disabled:opacity-50"
                            />

                            <button
                                type="button"
                                :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
                                :aria-pressed="showPassword"
                                class="absolute inset-y-0 right-0 flex cursor-pointer items-center justify-center px-4 text-muted transition-colors hover:text-pink"
                                @click="showPassword = !showPassword"
                            >
                                <BaseIcon
                                    v-if="!showPassword"
                                    name="eye"
                                    class="size-5"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    aria-hidden="true"
                                />

                                <BaseIcon
                                    v-else
                                    name="eye-off"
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
                    </div>

                    <p
                        v-if="error"
                        role="alert"
                        class="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
                    >
                        {{ error }}
                    </p>

                    <p
                        v-if="user && !error"
                        role="status"
                        class="rounded-lg border border-mint/20 bg-mint/10 p-3 text-sm text-mint"
                    >
                        Добро пожаловать, {{ user.name }}!
                    </p>

                    <button
                        type="submit"
                        :disabled="isLoading"
                        class="flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg bg-pink px-6 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <span
                            v-if="isLoading"
                            class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />

                        {{ isLoading ? 'Выполняется вход...' : 'Войти' }}
                    </button>
                </form>

                <p class="text-xs leading-relaxed text-muted">
                    Нет доступа? Обратитесь к администратору.
                </p>

                <RouterLink
                    to="/"
                    class="flex w-fit items-center gap-2 self-center text-sm text-muted transition-colors hover:text-pink md:self-start"
                >
                    Вернуться на сайт
                </RouterLink>
            </div>
        </section>
    </main>
</template>
