import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAuthStore } from '@/stores/auth.js';
import * as authApi from '@/api/auth.js';
import { updateUser } from '@/api/users.js';
import { setAccessToken, setUnauthorizedHandler } from '@/api/client.js';
import { apiError, deferred } from './helpers/deferred.js';

vi.mock('@/api/auth.js', () => ({
    login: vi.fn(),
    logout: vi.fn(),
    getCurrentUser: vi.fn(),
    changePassword: vi.fn(),
}));
vi.mock('@/api/users.js', () => ({ updateUser: vi.fn() }));
vi.mock('@/api/client.js', () => ({ setAccessToken: vi.fn(), setUnauthorizedHandler: vi.fn() }));

const admin = { id: 1, name: 'Администратор', email: 'admin@example.test', isActive: true };
const credentials = { email: admin.email, password: 'unit-test-password' };

beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    setActivePinia(createPinia());
});

async function signedIn() {
    const store = useAuthStore();
    authApi.login.mockResolvedValue({ accessToken: 'test-token', user: admin });
    await store.login(credentials);
    return store;
}

describe('Auth store session lifecycle', () => {
    it('persists a successful session and prevents duplicate login requests', async () => {
        const request = deferred();
        authApi.login.mockReturnValue(request.promise);
        const store = useAuthStore();
        const first = store.login(credentials);
        expect(store.isLoading).toBe(true);
        expect(await store.login(credentials)).toBe(false);
        request.resolve({ accessToken: 'test-token', user: admin });
        expect(await first).toBe(true);
        expect(authApi.login).toHaveBeenCalledTimes(1);
        expect(store.isAuthenticated).toBe(true);
        expect(store.isLoading).toBe(false);
        expect(sessionStorage.getItem('accessToken')).toBe('test-token');
        expect(setAccessToken).toHaveBeenLastCalledWith('test-token');
    });

    it.each([
        [401, 'Неверный email или пароль'],
        [429, 'Слишком много попыток. Попробуйте позже'],
    ])('keeps login errors local (%i)', async (status, message) => {
        authApi.login.mockRejectedValue(apiError(status));
        const store = useAuthStore();
        expect(await store.login(credentials)).toBe(false);
        expect(store.error).toBe(message);
        expect(store.isAuthenticated).toBe(false);
        expect(store.isLoading).toBe(false);
    });

    it('restores a saved session once for concurrent route guards', async () => {
        sessionStorage.setItem('accessToken', 'saved-token');
        const request = deferred();
        authApi.getCurrentUser.mockReturnValue(request.promise);
        const store = useAuthStore();
        const first = store.restoreSession();
        const second = store.restoreSession();
        expect(authApi.getCurrentUser).toHaveBeenCalledTimes(1);
        expect(store.isInitialized).toBe(false);
        expect(store.isAuthenticated).toBe(false);
        request.resolve(admin);
        await Promise.all([first, second]);
        await store.restoreSession();
        expect(authApi.getCurrentUser).toHaveBeenCalledTimes(1);
        expect(store.isAuthenticated).toBe(true);
        expect(store.isInitialized).toBe(true);
    });

    it('removes an expired saved token and does not restore it again', async () => {
        sessionStorage.setItem('accessToken', 'expired-token');
        authApi.getCurrentUser.mockRejectedValue(apiError(401));
        const store = useAuthStore();
        await store.restoreSession();
        await store.restoreSession();
        expect(store.accessToken).toBe(null);
        expect(store.user).toBe(null);
        expect(sessionStorage.getItem('accessToken')).toBe(null);
        expect(authApi.getCurrentUser).toHaveBeenCalledTimes(1);
    });

    it('allows restoration to retry after a transient network failure', async () => {
        sessionStorage.setItem('accessToken', 'saved-token');
        authApi.getCurrentUser.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(admin);
        const store = useAuthStore();
        await store.restoreSession();
        expect(store.isInitialized).toBe(false);
        expect(store.accessToken).toBe('saved-token');
        await store.restoreSession();
        expect(authApi.getCurrentUser).toHaveBeenCalledTimes(2);
        expect(store.isAuthenticated).toBe(true);
    });

    it('does not resurrect a session from a late profile response after logout', async () => {
        const store = await signedIn();
        const request = deferred();
        authApi.getCurrentUser.mockReturnValue(request.promise);
        const pending = store.fetchUser();
        authApi.logout.mockResolvedValue();
        expect(await store.logout()).toBe(true);
        request.resolve(admin);
        expect(await pending).toBe(false);
        expect(store.user).toBe(null);
        expect(store.isAuthenticated).toBe(false);
    });

    it('keeps freshly saved profile data when an older refresh finishes afterwards', async () => {
        const store = await signedIn();
        const request = deferred();
        authApi.getCurrentUser.mockReturnValue(request.promise);
        const pending = store.fetchUser();
        updateUser.mockResolvedValue({ ...admin, name: 'Новое имя' });
        await store.updateProfile({ name: ' Новое имя ', email: ' ADMIN@example.test ' });
        request.resolve(admin);
        await pending;
        expect(store.user.name).toBe('Новое имя');
        expect(updateUser).toHaveBeenCalledWith(1, { name: 'Новое имя', email: admin.email });
    });

    it('does not sign out when the current password is incorrect', async () => {
        const store = await signedIn();
        authApi.changePassword.mockRejectedValue(apiError(401, 'Текущий пароль неверен'));
        expect(
            await store.changePassword({
                currentPassword: 'wrong',
                newPassword: 'new-password-123',
            }),
        ).toBe(false);
        expect(store.isAuthenticated).toBe(true);
        expect(store.passwordError).toBe('Текущий пароль неверен');
        expect(store.isChangingPassword).toBe(false);
    });

    it('clears the session after a successful password change and sends only API fields', async () => {
        const store = await signedIn();
        authApi.changePassword.mockResolvedValue();
        const form = {
            currentPassword: 'old-password-123',
            newPassword: 'new-password-123',
            confirmPassword: 'new-password-123',
        };
        expect(await store.changePassword(form)).toBe(true);
        expect(authApi.changePassword).toHaveBeenCalledWith({
            currentPassword: form.currentPassword,
            newPassword: form.newPassword,
        });
        expect(store.isAuthenticated).toBe(false);
        expect(sessionStorage.getItem('accessToken')).toBe(null);
    });

    it('reports a failed remote logout without pretending all sessions were revoked', async () => {
        const store = await signedIn();
        authApi.logout.mockRejectedValue(new Error('offline'));
        expect(await store.logout()).toBe(false);
        expect(store.isAuthenticated).toBe(true);
        expect(store.logoutError).toBe('Не удалось подключиться к серверу');
        expect(store.isLoggingOut).toBe(false);
    });

    it('clears a session when logout reports that it is already expired', async () => {
        const store = await signedIn();
        authApi.logout.mockRejectedValue(apiError(401));
        expect(await store.logout()).toBe(true);
        expect(store.isAuthenticated).toBe(false);
    });

    it('can sign in when browser storage is unavailable', async () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        const store = await signedIn();
        expect(store.isAuthenticated).toBe(true);
        expect(setUnauthorizedHandler).toHaveBeenCalledTimes(1);
    });
});
