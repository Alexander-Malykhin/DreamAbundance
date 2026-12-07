import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 10000,

    headers: {
        Accept: 'application/json',
    },
});

let unauthorizedHandler = null;
let isHandlingUnauthorized = false;
let accessToken = null;

export function setAccessToken(token) {
    accessToken = token || null;

    if (accessToken) {
        api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
    } else {
        delete api.defaults.headers.common.Authorization;
    }
}

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const status = error.response?.status;
        const config = error.config;
        const url = config?.url ?? '';

        const isLoginRequest = url.endsWith('/auth/login');
        const isPasswordRequest = url.endsWith('/auth/password');
        const isLogoutRequest = url.endsWith('/auth/logout');

        const requestAuthorization =
            config?.headers?.get?.('Authorization') ?? config?.headers?.Authorization;

        const isCurrentSession = accessToken && requestAuthorization === `Bearer ${accessToken}`;

        if (
            typeof window !== 'undefined' &&
            status === 401 &&
            isCurrentSession &&
            !isLoginRequest &&
            !isPasswordRequest &&
            !isLogoutRequest &&
            !isHandlingUnauthorized &&
            unauthorizedHandler
        ) {
            isHandlingUnauthorized = true;

            try {
                await unauthorizedHandler(error);
            } catch {
                // Сохраняем исходную ошибку API.
            } finally {
                isHandlingUnauthorized = false;
            }
        }

        return Promise.reject(error);
    },
);

export default api;
