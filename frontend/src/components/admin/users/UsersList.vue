<script setup>
import UserAvatar from './UserAvatar.vue';
import UserCard from './UserCard.vue';
import UserStatus from './UserStatus.vue';
import UserActions from './UserActions.vue';
import AdminListSkeleton from '@components/admin/AdminListSkeleton.vue';

defineProps({
    users: {
        type: Array,
        default: () => [],
    },

    currentUserId: {
        type: Number,
        default: null,
    },

    isLoading: {
        type: Boolean,
        default: false,
    },

    disabled: {
        type: Boolean,
        default: false,
    },

    error: {
        type: String,
        default: null,
    },
});

const emit = defineEmits(['edit', 'retry']);

const formatDate = (value) => {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('ru-RU').format(date);
};
</script>

<template>
    <section
        class="min-w-0 md:rounded-xl md:border md:border-border md:bg-surface"
        :aria-busy="isLoading"
    >
        <p v-if="isLoading" role="status" class="sr-only">Загрузка администраторов…</p>

        <div v-if="isLoading && !users.length" class="p-4">
            <AdminListSkeleton :count="3" />
        </div>

        <div
            v-if="error"
            class="flex flex-col items-center gap-4 rounded-xl border border-red-500/20 bg-red-500/5 p-8 text-center"
            role="alert"
        >
            <p class="text-sm text-red-400">
                {{ error }}
            </p>

            <button
                type="button"
                class="cursor-pointer rounded-lg bg-pink px-4 py-3 text-sm text-on-accent"
                @click="emit('retry')"
            >
                Повторить запрос
            </button>
        </div>

        <div
            v-if="!users.length && !isLoading && !error"
            class="rounded-xl border border-dashed border-border p-10 text-center md:border-0"
        >
            <p class="text-sm text-text-muted">Администраторы не найдены.</p>
        </div>

        <template v-if="users.length">
            <div class="hidden overflow-x-auto rounded-t-xl xl:block">
                <table class="w-full text-left text-sm">
                    <thead class="bg-white/5 text-xs text-text-muted">
                        <tr>
                            <th scope="col" class="px-6 py-4 font-medium">Администратор</th>

                            <th scope="col" class="px-5 py-4 font-medium">Email</th>

                            <th scope="col" class="px-5 py-4 font-medium">Доступ</th>

                            <th scope="col" class="px-5 py-4 font-medium">Создан</th>

                            <th scope="col" class="px-5 py-4">
                                <span class="sr-only">Действия</span>
                            </th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-border">
                        <tr
                            v-for="user in users"
                            :key="user.id"
                            class="transition-colors hover:bg-white/5"
                        >
                            <td class="px-6 py-5">
                                <div class="flex min-w-0 items-center gap-3">
                                    <UserAvatar :name="user.name" />

                                    <div class="flex min-w-0 flex-col gap-1">
                                        <span class="wrap-break-word font-medium text-white">
                                            {{ user.name }}
                                        </span>

                                        <span class="text-xs text-text-muted">
                                            {{
                                                user.id === currentUserId
                                                    ? 'Это вы'
                                                    : 'Администратор'
                                            }}
                                        </span>
                                    </div>
                                </div>
                            </td>

                            <td class="wrap-break-word px-5 py-5 text-xs text-text-muted">
                                {{ user.email }}
                            </td>

                            <td class="px-5 py-5">
                                <UserStatus :is-active="user.isActive" />
                            </td>

                            <td class="whitespace-nowrap px-5 py-5 text-xs text-text-muted">
                                {{ formatDate(user.createdAt) }}
                            </td>

                            <td class="px-5 py-5">
                                <div class="flex justify-end">
                                    <UserActions
                                        :user="user"
                                        :disabled="disabled"
                                        @edit="emit('edit', $event)"
                                    />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="flex flex-col gap-3 md:gap-0 md:divide-y md:divide-border xl:hidden">
                <UserCard
                    v-for="user in users"
                    :key="user.id"
                    :user="user"
                    :current-user-id="currentUserId"
                    :disabled="disabled"
                    @edit="emit('edit', $event)"
                />
            </div>

            <slot name="pagination" />
        </template>
    </section>
</template>
