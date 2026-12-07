import { defineStore, acceptHMRUpdate } from 'pinia';
import { ref, computed } from 'vue';

import {
    getUsers,
    getUsersStats,
    getUserById,
    createUser as createUserRequest,
    updateUser as updateUserRequest,
    deleteUser as deleteUserRequest,
} from '@/api/users.js';

export const useUsersStore = defineStore('users', () => {
    const users = ref([]);
    const currentUser = ref(null);

    const isLoading = ref(false);
    const isUserLoading = ref(false);
    const isCreating = ref(false);
    const isUpdating = ref(false);
    const isDeleting = ref(false);

    const error = ref(null);
    const userError = ref(null);
    const createError = ref(null);
    const updateError = ref(null);
    const deleteError = ref(null);

    const createErrorStatus = ref(null);
    const updateErrorStatus = ref(null);
    const deleteErrorStatus = ref(null);

    const stats = ref({
        total: 0,
        active: 0,
        inactive: 0,
    });

    const isStatsLoading = ref(false);
    const statsError = ref(null);

    const createDefaultPagination = () => ({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
    });

    const createDefaultFilters = () => ({
        search: '',
        isActive: null,
    });

    const pagination = ref(createDefaultPagination());
    const filters = ref(createDefaultFilters());

    let listRequestId = 0;
    let userRequestId = 0;
    let statsRequestId = 0;

    const total = computed(() => pagination.value.total);

    const isMutating = computed(() => {
        return isCreating.value || isUpdating.value || isDeleting.value;
    });

    const isBusy = computed(() => {
        return isLoading.value || isMutating.value;
    });

    const getErrorMessage = (err, fallback) => {
        return err.response?.data?.message || fallback;
    };

    const buildQuery = () => {
        const params = {
            page: pagination.value.page,
            limit: pagination.value.limit,
        };

        const search = filters.value.search.trim();

        if (search) {
            params.search = search;
        }

        if (typeof filters.value.isActive === 'boolean') {
            params.isActive = filters.value.isActive;
        }

        return params;
    };

    async function loadUsers() {
        const requestId = ++listRequestId;

        isLoading.value = true;
        error.value = null;

        try {
            const data = await getUsers(buildQuery());

            if (requestId !== listRequestId) return null;

            users.value = data.items;

            pagination.value = {
                ...pagination.value,
                ...data.pagination,
            };

            return data;
        } catch (err) {
            if (requestId !== listRequestId) return null;

            error.value = getErrorMessage(err, 'Не удалось загрузить администраторов');

            return null;
        } finally {
            if (requestId === listRequestId) {
                isLoading.value = false;
            }
        }
    }

    async function loadStats() {
        const requestId = ++statsRequestId;
        isStatsLoading.value = true;
        statsError.value = null;

        try {
            const response = await getUsersStats();
            if (requestId !== statsRequestId) return null;
            stats.value = response;
            return response;
        } catch (err) {
            if (requestId !== statsRequestId) return null;
            statsError.value = getErrorMessage(
                err,
                'Не удалось загрузить статистику администраторов',
            );
            return null;
        } finally {
            if (requestId === statsRequestId) isStatsLoading.value = false;
        }
    }

    async function loadUser(id) {
        const requestId = ++userRequestId;

        isUserLoading.value = true;
        userError.value = null;
        currentUser.value = null;

        try {
            const data = await getUserById(id);

            if (requestId !== userRequestId) return null;

            currentUser.value = data;

            return data;
        } catch (err) {
            if (requestId !== userRequestId) return null;

            userError.value = getErrorMessage(err, 'Не удалось загрузить администратора');

            return null;
        } finally {
            if (requestId === userRequestId) {
                isUserLoading.value = false;
            }
        }
    }

    async function createUser(payload) {
        if (isBusy.value) return null;

        isCreating.value = true;
        createError.value = null;
        createErrorStatus.value = null;

        try {
            const user = await createUserRequest(payload);

            await loadUsers();

            return user;
        } catch (err) {
            createErrorStatus.value = err.response?.status ?? null;

            createError.value = getErrorMessage(err, 'Не удалось создать администратора');

            return null;
        } finally {
            isCreating.value = false;
        }
    }

    async function updateUser(id, payload) {
        if (isBusy.value) return null;

        isUpdating.value = true;
        updateError.value = null;
        updateErrorStatus.value = null;

        try {
            const user = await updateUserRequest(id, payload);

            if (currentUser.value?.id === id) {
                currentUser.value = user;
            }

            await loadUsers();

            return user;
        } catch (err) {
            updateErrorStatus.value = err.response?.status ?? null;

            updateError.value = getErrorMessage(err, 'Не удалось обновить администратора');

            return null;
        } finally {
            isUpdating.value = false;
        }
    }

    async function deleteUser(id) {
        if (isBusy.value) return false;

        isDeleting.value = true;
        deleteError.value = null;
        deleteErrorStatus.value = null;

        try {
            await deleteUserRequest(id);

            if (currentUser.value?.id === id) {
                currentUser.value = null;
            }

            if (users.value.length === 1 && pagination.value.page > 1) {
                pagination.value.page -= 1;
            }

            await loadUsers();

            return true;
        } catch (err) {
            deleteErrorStatus.value = err.response?.status ?? null;

            deleteError.value = getErrorMessage(err, 'Не удалось удалить администратора');

            return false;
        } finally {
            isDeleting.value = false;
        }
    }

    async function setPage(page) {
        if (isMutating.value) return;

        if (!Number.isInteger(page) || page < 1 || page > pagination.value.totalPages) {
            return;
        }

        if (page === pagination.value.page) return;

        pagination.value.page = page;

        return await loadUsers();
    }

    async function setFilters(payload) {
        if (isMutating.value) return;

        filters.value = {
            ...filters.value,
            ...payload,
        };

        pagination.value.page = 1;

        return await loadUsers();
    }

    async function resetFilters() {
        if (isMutating.value) return;

        filters.value = createDefaultFilters();
        pagination.value.page = 1;

        return await loadUsers();
    }

    function clearErrors() {
        error.value = null;
        userError.value = null;
        createError.value = null;
        updateError.value = null;
        deleteError.value = null;

        createErrorStatus.value = null;
        updateErrorStatus.value = null;
        deleteErrorStatus.value = null;
    }

    function resetStore() {
        listRequestId += 1;
        userRequestId += 1;
        statsRequestId += 1;
        stats.value = { total: 0, active: 0, inactive: 0 };
        statsError.value = null;
        isStatsLoading.value = false;

        users.value = [];
        currentUser.value = null;

        pagination.value = createDefaultPagination();
        filters.value = createDefaultFilters();

        isLoading.value = false;
        isUserLoading.value = false;

        clearErrors();
    }

    return {
        users,
        currentUser,
        total,

        pagination,
        filters,

        isLoading,
        isUserLoading,
        isCreating,
        isUpdating,
        isDeleting,
        isBusy,
        isMutating,

        error,
        userError,
        createError,
        updateError,
        deleteError,

        createErrorStatus,
        updateErrorStatus,
        deleteErrorStatus,

        loadUsers,
        loadUser,
        createUser,
        updateUser,
        deleteUser,

        setPage,
        setFilters,
        resetFilters,
        clearErrors,
        resetStore,

        stats,
        isStatsLoading,
        statsError,
        loadStats,
    };
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useUsersStore, import.meta.hot));
}
