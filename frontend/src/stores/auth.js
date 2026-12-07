import { defineStore, acceptHMRUpdate } from 'pinia';
import { ref, computed } from 'vue';

import {
    login as loginRequest,
    logout as logoutRequest,
    changePassword as changePasswordRequest,
    getCurrentUser,
} from '@/api/auth.js';

import { updateUser } from '@/api/users.js';

import { setAccessToken, setUnauthorizedHandler } from '@/api/client.js';

export const useAuthStore = defineStore('auth', () => {
    const user = ref(null);
    const accessToken = ref(null);

    const isLoading = ref(false);
    const isInitialized = ref(false);

    const isUpdatingProfile = ref(false);
    const isChangingPassword = ref(false);
    const isLoggingOut = ref(false);

    const error = ref(null);
    const profileError = ref(null);
    const passwordError = ref(null);
    const logoutError = ref(null);

    let restorePromise = null;
    let userRequestId = 0;

    const isAuthenticated = computed(() => {
        return Boolean(accessToken.value && user.value);
    });

    const isBusy = computed(() => {
        return (
            isLoading.value ||
            isUpdatingProfile.value ||
            isChangingPassword.value ||
            isLoggingOut.value
        );
    });

    const getErrorMessage = (err, fallback) => {
        if (!err.response) {
            return 'Не удалось подключиться к серверу';
        }

        return err.response?.data?.message || fallback;
    };

    function saveSession(token) {
        accessToken.value = token;

        if (typeof window !== 'undefined') {
            try {
                sessionStorage.setItem('accessToken', token);
            } catch {
                // The in-memory session still works when browser storage is unavailable.
            }
        }

        setAccessToken(token);
    }

    function clearSession() {
        userRequestId += 1;
        user.value = null;
        accessToken.value = null;

        if (typeof window !== 'undefined') {
            try {
                sessionStorage.removeItem('accessToken');
            } catch {
                // Storage may be unavailable in private or restricted browser contexts.
            }
        }

        setAccessToken(null);
    }

    function clearErrors() {
        error.value = null;
        profileError.value = null;
        passwordError.value = null;
        logoutError.value = null;
    }

    async function login(credentials) {
        if (isBusy.value) return false;

        isLoading.value = true;

        clearErrors();
        clearSession();

        try {
            const response = await loginRequest(credentials);

            saveSession(response.accessToken);

            user.value = response.user;
            isInitialized.value = true;

            return true;
        } catch (err) {
            const status = err.response?.status;

            if (status === 401) {
                error.value = 'Неверный email или пароль';
            } else if (status === 429) {
                error.value = 'Слишком много попыток. Попробуйте позже';
            } else {
                error.value = getErrorMessage(err, 'Ошибка авторизации');
            }

            return false;
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchUser() {
        if (!accessToken.value) return false;

        const token = accessToken.value;
        const requestId = ++userRequestId;

        try {
            const currentUser = await getCurrentUser();

            if (accessToken.value !== token || requestId !== userRequestId) return false;

            user.value = currentUser;

            return true;
        } catch (err) {
            if (
                err.response?.status === 401 &&
                accessToken.value === token &&
                requestId === userRequestId
            ) {
                clearSession();
            }

            return false;
        }
    }

    async function restoreSession() {
        if (isInitialized.value) return;

        if (restorePromise) {
            return restorePromise;
        }

        restorePromise = (async () => {
            if (typeof window === 'undefined') return;

            let token;

            try {
                token = sessionStorage.getItem('accessToken');
            } catch {
                // A fresh tab with unavailable storage has no persisted session to restore.
                isInitialized.value = true;
                return;
            }

            if (!token) {
                isInitialized.value = true;
                return;
            }

            saveSession(token);

            const restored = await fetchUser();

            if (accessToken.value === token) {
                // A temporary network error must not permanently disable restoration retries.
                isInitialized.value = restored;
            } else if (!accessToken.value) {
                isInitialized.value = true;
            }
        })();

        try {
            await restorePromise;
        } finally {
            restorePromise = null;
        }
    }

    async function updateProfile(payload) {
        if (!isAuthenticated.value || isBusy.value) return null;

        isUpdatingProfile.value = true;
        profileError.value = null;

        const userId = user.value.id;
        const token = accessToken.value;

        try {
            const updatedUser = await updateUser(userId, {
                name: payload.name.trim(),
                email: payload.email.trim().toLowerCase(),
            });

            if (accessToken.value !== token) return null;

            userRequestId += 1;
            user.value = {
                ...user.value,
                ...updatedUser,
            };

            return user.value;
        } catch (err) {
            const status = err.response?.status;

            if (status === 409) {
                profileError.value = 'Пользователь с таким email уже существует';
            } else {
                profileError.value = getErrorMessage(err, 'Не удалось сохранить профиль');
            }

            return null;
        } finally {
            isUpdatingProfile.value = false;
        }
    }

    async function changePassword(credentials) {
        if (!isAuthenticated.value || isBusy.value) return false;

        isChangingPassword.value = true;
        passwordError.value = null;

        const token = accessToken.value;

        try {
            await changePasswordRequest({
                currentPassword: credentials.currentPassword,
                newPassword: credentials.newPassword,
            });

            if (accessToken.value === token) {
                clearSession();
            }

            return true;
        } catch (err) {
            const status = err.response?.status;

            if (status === 401) {
                passwordError.value =
                    err.response?.data?.message || 'Не удалось подтвердить текущий пароль';
            } else if (status === 429) {
                passwordError.value = 'Слишком много попыток. Попробуйте позже';
            } else {
                passwordError.value = getErrorMessage(err, 'Не удалось изменить пароль');
            }

            return false;
        } finally {
            isChangingPassword.value = false;
        }
    }

    async function logout() {
        if (isBusy.value) return false;

        isLoggingOut.value = true;
        logoutError.value = null;

        try {
            if (accessToken.value) {
                await logoutRequest();
            }

            clearSession();

            return true;
        } catch (err) {
            if (err.response?.status === 401) {
                clearSession();

                return true;
            }

            logoutError.value = getErrorMessage(err, 'Не удалось завершить все сессии');

            return false;
        } finally {
            isLoggingOut.value = false;
        }
    }

    if (typeof window !== 'undefined') {
        setUnauthorizedHandler(() => {
            const hadSession = Boolean(accessToken.value);
            const wasInitialized = isInitialized.value;

            clearSession();

            if (hadSession && wasInitialized && window.location.pathname !== '/admin/login') {
                window.location.replace('/admin/login');
            }
        });
    }

    return {
        user,
        accessToken,

        isLoading,
        isInitialized,
        isAuthenticated,
        isBusy,

        isUpdatingProfile,
        isChangingPassword,
        isLoggingOut,

        error,
        profileError,
        passwordError,
        logoutError,

        login,
        logout,
        fetchUser,
        restoreSession,

        updateProfile,
        changePassword,

        clearSession,
        clearErrors,
    };
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useAuthStore, import.meta.hot));
}
