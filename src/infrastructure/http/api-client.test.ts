// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { API_URL, apiClient, tokenStorage } from './api-client';

/**
 * FS2, FS3 e FT1 do code review: o interceptor só encerra a sessão quando a API recusa o
 * refresh token, e não renova de novo o que outra aba já renovou.
 */

const api = new MockAdapter(apiClient);
const refreshEndpoint = new MockAdapter(axios);
const REFRESH_URL = `${API_URL}/auth/refresh`;

/** JWT de mentira com o exp (só o payload importa para o adapter). */
const fakeJwt = (expiresInSeconds = 3600) =>
    `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expiresInSeconds }))}.signature`;

const newTokens = () => ({ accessToken: 'access-novo', refreshToken: fakeJwt() });

let redirect: ReturnType<typeof vi.fn>;

beforeEach(() => {
    api.reset();
    refreshEndpoint.reset();
    localStorage.clear();
    redirect = vi.fn();
    vi.stubGlobal('location', { pathname: '/inicio', replace: redirect });
    tokenStorage.setTokens('access-antigo', fakeJwt());
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('quando o refresh falha', () => {
    it('sem internet: a requisição falha, mas a sessão continua', async () => {
        api.onGet('/accounts').reply(401);
        refreshEndpoint.onPost(REFRESH_URL).networkError();

        await expect(apiClient.get('/accounts')).rejects.toThrow('Network Error');
        expect(tokenStorage.getRefreshToken()).not.toBeNull();
        expect(redirect).not.toHaveBeenCalled();
    });

    it('API fora do ar (502): a sessão continua', async () => {
        api.onGet('/accounts').reply(401);
        refreshEndpoint.onPost(REFRESH_URL).reply(502);

        await expect(apiClient.get('/accounts')).rejects.toBeDefined();
        expect(tokenStorage.getAccessToken()).toBe('access-antigo');
        expect(redirect).not.toHaveBeenCalled();
    });

    it('a API recusou o refresh token (401): limpa a sessão e vai para o login', async () => {
        api.onGet('/accounts').reply(401);
        refreshEndpoint.onPost(REFRESH_URL).reply(401);

        await expect(apiClient.get('/accounts')).rejects.toBeDefined();
        expect(tokenStorage.getRefreshToken()).toBeNull();
        expect(redirect).toHaveBeenCalledWith('/login?redirect=%2Finicio');
    });
});

describe('quando o refresh funciona', () => {
    it('repete a requisição com o token novo', async () => {
        api.onGet('/accounts')
            .replyOnce(401)
            .onGet('/accounts')
            .reply((config) => [200, config.headers?.Authorization]);
        refreshEndpoint.onPost(REFRESH_URL).reply(200, newTokens());

        const { data } = await apiClient.get('/accounts');

        expect(data).toBe('Bearer access-novo');
        expect(tokenStorage.getAccessToken()).toBe('access-novo');
    });

    it('duas requisições que vencem juntas fazem um refresh só', async () => {
        api.onGet('/a').replyOnce(401).onGet('/a').reply(200);
        api.onGet('/b').replyOnce(401).onGet('/b').reply(200);
        const refresh = vi.fn((): [number, unknown] => [200, newTokens()]);
        refreshEndpoint.onPost(REFRESH_URL).reply(refresh);

        await Promise.all([apiClient.get('/a'), apiClient.get('/b')]);

        expect(refresh).toHaveBeenCalledTimes(1);
    });
});

describe('várias abas', () => {
    it('outra aba já renovou: usa o token novo sem chamar a API', async () => {
        api.onGet('/accounts')
            .replyOnce(() => {
                // Enquanto esta requisição voltava com 401, outra aba renovou e gravou o par novo
                localStorage.setItem('cc_access_token', 'access-da-outra-aba');
                return [401];
            })
            .onGet('/accounts')
            .reply((config) => [200, config.headers?.Authorization]);
        const refresh = vi.fn((): [number] => [500]);
        refreshEndpoint.onPost(REFRESH_URL).reply(refresh);

        const { data } = await apiClient.get('/accounts');

        expect(data).toBe('Bearer access-da-outra-aba');
        expect(refresh).not.toHaveBeenCalled();
    });

    it('o refresh roda dentro da trava entre abas (navigator.locks)', async () => {
        const request = vi.fn((_name: string, task: () => Promise<unknown>) => task());
        vi.stubGlobal('navigator', { locks: { request } });
        api.onGet('/accounts').replyOnce(401).onGet('/accounts').reply(200);
        refreshEndpoint.onPost(REFRESH_URL).reply(200, newTokens());

        await apiClient.get('/accounts');

        expect(request).toHaveBeenCalledWith('cc-refresh', expect.any(Function));
    });
});

describe('cookie de sessão', () => {
    it('não leva token, só a marca de sessão', () => {
        const setCookie = vi.spyOn(document, 'cookie', 'set');

        tokenStorage.setTokens('access-x', fakeJwt());

        const written = setCookie.mock.calls.map(([value]) => value);
        expect(written.some((c) => c.startsWith('cc_session=1;'))).toBe(true);
        expect(written.some((c) => c.includes('access-x'))).toBe(false);
        setCookie.mockRestore();
    });
});