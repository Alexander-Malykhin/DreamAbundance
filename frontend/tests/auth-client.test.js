import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import api, { setAccessToken, setUnauthorizedHandler } from '@/api/client.js';
import { deferred } from './helpers/deferred.js';

const rejectUnauthorized = (config) => Promise.reject({ config, response: { status: 401 } });

beforeEach(() => {
    setAccessToken(null);
    setUnauthorizedHandler(null);
});

describe('Authenticated API client', () => {
    it('sets and removes bearer headers for subsequent requests', async () => {
        const adapter = vi.fn(async (config) => ({ status: 200, data: {}, config, headers: {} }));
        setAccessToken('token');
        await api.get('/products', { adapter });
        expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer token');
        setAccessToken(null);
        await api.get('/products', { adapter });
        expect(adapter.mock.calls[1][0].headers.get('Authorization')).toBeUndefined();
    });

    it.each(['/auth/login', '/auth/password', '/auth/logout'])(
        'leaves %s failures to their owning form',
        async (url) => {
            const onUnauthorized = vi.fn();
            setAccessToken('token');
            setUnauthorizedHandler(onUnauthorized);
            await expect(api.post(url, {}, { adapter: rejectUnauthorized })).rejects.toMatchObject({
                response: { status: 401 },
            });
            expect(onUnauthorized).not.toHaveBeenCalled();
        },
    );

    it('handles parallel expired-session responses once while logout is pending', async () => {
        const handler = deferred();
        const onUnauthorized = vi.fn(() => handler.promise);
        setAccessToken('token');
        setUnauthorizedHandler(onUnauthorized);
        const first = api.get('/products', { adapter: rejectUnauthorized }).catch((error) => error);
        const second = api
            .get('/categories', { adapter: rejectUnauthorized })
            .catch((error) => error);
        await flushPromises();
        expect(onUnauthorized).toHaveBeenCalledTimes(1);
        handler.resolve();
        await Promise.all([first, second]);
    });

    it('does not expire a new session because an old request returned 401', async () => {
        const request = deferred();
        let capturedConfig;
        const onUnauthorized = vi.fn();
        setAccessToken('old-token');
        setUnauthorizedHandler(onUnauthorized);
        const pending = api
            .get('/products', {
                adapter: (config) => {
                    capturedConfig = config;
                    return request.promise;
                },
            })
            .catch((error) => error);
        await flushPromises();
        setAccessToken('new-token');
        request.reject({ config: capturedConfig, response: { status: 401 } });
        await pending;
        expect(onUnauthorized).not.toHaveBeenCalled();
    });
});
