<script setup>
import { computed, ref, onMounted } from 'vue';
import { storeToRefs } from 'pinia';

import { useUsersStore } from '@/stores/users.js';
import { useAuthStore } from '@/stores/auth.js';
import { useToastStore } from '@/stores/toast.js';

import { useUnsavedChanges } from '@/composables/useUnsavedChanges.js';

import UsersHeading from '@components/admin/users/UsersHeading.vue';
import UsersFilters from '@components/admin/users/UsersFilters.vue';
import UsersList from '@components/admin/users/UsersList.vue';
import UsersPagination from '@components/admin/users/UsersPagination.vue';
import UsersNotice from '@components/admin/users/UsersNotice.vue';

import UserCreateModal from '@components/admin/users/UserCreateModal.vue';
import UserEditModal from '@components/admin/users/UserEditModal.vue';
import UserDeleteModal from '@components/admin/users/UserDeleteModal.vue';

const usersStore = useUsersStore();
const authStore = useAuthStore();
const toastStore = useToastStore();

const {
    users,
    pagination,
    filters,
    stats,
    isLoading,
    isStatsLoading,
    isMutating,
    error,
    statsError,
} = storeToRefs(usersStore);

const isCreateModalOpen = ref(false);
const selectedUser = ref(null);
const userToDelete = ref(null);

const currentUserId = computed(() => {
    return authStore.user?.id ?? null;
});

const activeCount = computed(() => {
    if (isStatsLoading.value || statsError.value) {
        return null;
    }

    return stats.value.active;
});

const isModalOpen = computed(() => {
    return isCreateModalOpen.value || selectedUser.value !== null || userToDelete.value !== null;
});

const isBusy = computed(() => {
    return isLoading.value || isMutating.value;
});

useUnsavedChanges({
    hasChanges: false,
    isBusy: isMutating,

    onBlocked: () => {
        toastStore.warning('Дождитесь завершения текущей операции');
    },
});

const loadPage = async () => {
    await Promise.all([usersStore.loadUsers(), usersStore.loadStats()]);
};

const handleCreate = () => {
    if (isBusy.value || isModalOpen.value) return;

    isCreateModalOpen.value = true;
};

const handleCloseCreate = () => {
    isCreateModalOpen.value = false;
};

const handleEdit = (user) => {
    if (isBusy.value || isModalOpen.value) return;

    selectedUser.value = user;
};

const handleCloseEdit = () => {
    selectedUser.value = null;
};

const handleDelete = (user) => {
    if (isBusy.value || isModalOpen.value) return;

    if (user.id === currentUserId.value) {
        toastStore.warning('Нельзя удалить собственную учётную запись');

        return;
    }

    if (user.isActive && activeCount.value !== null && activeCount.value <= 1) {
        toastStore.warning('Нельзя удалить последнего активного администратора');

        return;
    }

    userToDelete.value = user;
};

const handleCloseDelete = () => {
    userToDelete.value = null;
};

const refreshStats = async () => {
    await usersStore.loadStats();
};

onMounted(loadPage);
</script>

<template>
    <div class="flex min-w-0 flex-col gap-5 sm:gap-6">
        <UsersHeading
            :total="stats.total"
            :active="stats.active"
            :disabled="isBusy || isModalOpen"
            @create="handleCreate"
        />

        <UsersFilters
            :filters="filters"
            :disabled="isMutating || isModalOpen"
            @change="usersStore.setFilters"
        />

        <div
            v-if="statsError"
            role="alert"
            class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-yellow/20 bg-yellow/10 p-4"
        >
            <p class="text-xs text-yellow">
                {{ statsError }}
            </p>

            <button
                type="button"
                :disabled="isStatsLoading"
                class="cursor-pointer text-xs text-yellow underline disabled:opacity-50"
                @click="usersStore.loadStats"
            >
                Повторить
            </button>
        </div>

        <UsersList
            :users="users"
            :current-user-id="currentUserId"
            :is-loading="isLoading"
            :disabled="isMutating || isModalOpen"
            :error="error"
            @edit="handleEdit"
            @retry="usersStore.loadUsers"
        >
            <template #pagination>
                <div
                    v-if="pagination.totalPages <= 1"
                    class="hidden items-center justify-between gap-3 border-t border-border px-6 py-5 text-xs text-text-muted xl:flex"
                >
                    <span> Всего: {{ stats.total }} · Активных: {{ stats.active }} </span>

                    <span v-if="pagination.totalPages === 1"> Страница 1 из 1 </span>
                </div>

                <UsersPagination
                    :pagination="pagination"
                    :disabled="isBusy || isModalOpen"
                    @change-page="usersStore.setPage"
                />
            </template>
        </UsersList>

        <UsersNotice />

        <UserCreateModal
            v-if="isCreateModalOpen"
            @close="handleCloseCreate"
            @created="refreshStats"
        />

        <UserEditModal
            v-if="selectedUser"
            :key="selectedUser.id"
            :user="selectedUser"
            :current-user-id="currentUserId"
            :active-count="activeCount"
            @close="handleCloseEdit"
            @updated="refreshStats"
            @delete="handleDelete"
        />

        <UserDeleteModal
            v-if="userToDelete"
            :key="userToDelete.id"
            :user="userToDelete"
            :current-user-id="currentUserId"
            :active-count="activeCount"
            @close="handleCloseDelete"
            @deleted="refreshStats"
        />
    </div>
</template>
