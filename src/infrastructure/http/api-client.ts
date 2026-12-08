import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { LocalStorageTokenAdapter } from './local-storage-token.adapter';

export const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333/api/v1';

export const tokenStorage = new LocalStorageTokenAdapter();

export const apiClient = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
    const token = tokenStorage.getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/** Rotas em que um 401 é resposta do próprio fluxo (ex.: senha errada), não token vencido. */
const NO_REFRESH = [
    '/auth/login',
    '/auth/register',
    '/auth/google',
    '/auth/refresh',
    '/auth/forgot-password',
    '/auth/reset-password',
];

type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

/** O servidor recusou o refresh token (ou não há um): a sessão acabou de verdade. */
class SessionExpiredError extends Error { }

let refreshing: Promise<string> | null = null;

/** Troca o refresh token guardado por um par novo. */
async function requestNewTokens(): Promise<string> {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) throw new SessionExpiredError('Sem refresh token');

    try {
        const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(
            `${API_URL}/auth/refresh`,
            {},
            { headers: { Authorization: `Bearer ${refreshToken}` }, timeout: 15_000 },
        );
        tokenStorage.setTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
    } catch (err) {
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status === 401 || status === 403) throw new SessionExpiredError('Sessão expirada');
        // Sem internet, timeout, API reiniciando: não é motivo para encerrar a sessão
        throw err;
    }
}

/** Trava entre abas: só uma renova por vez. Sem suporte no navegador, roda sem trava. */
async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
    if (typeof navigator !== 'undefined' && navigator.locks) {
        return await navigator.locks.request('cc-refresh', task);
    }
    return task();
}

/**
 * Um único refresh por vez, na aba (promessa compartilhada) e entre abas (navigator.locks).
 * Dentro da trava, se o access token guardado já não é o que a requisição usou, outra aba
 * (ou uma requisição anterior) já renovou: usa o novo sem chamar a API. Sem isso, a segunda
 * aba renovava com o refresh token já trocado, levava 401 e deslogava.
 */
function refreshAccessToken(usedToken: string | null): Promise<string> {
    refreshing ??= withRefreshLock(async () => {
        const current = tokenStorage.getAccessToken();
        if (current && current !== usedToken) return current;
        return requestNewTokens();
    }).finally(() => {
        refreshing = null;
    });

    return refreshing;
}

function bearerOf(config: InternalAxiosRequestConfig) {
    const header = config.headers.Authorization;
    return typeof header === 'string' ? header.replace(/^Bearer /, '') : null;
}

apiClient.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const original = error.config as RetriableRequest | undefined;
        const url = original?.url ?? '';

        const shouldRefresh =
            error.response?.status === 401 &&
            original &&
            !original._retry &&
            !NO_REFRESH.some((path) => url.startsWith(path));

        if (!shouldRefresh) return Promise.reject(error);

        original._retry = true;
        try {
            const accessToken = await refreshAccessToken(bearerOf(original));
            original.headers.Authorization = `Bearer ${accessToken}`;
            return apiClient(original);
        } catch (refreshError) {
            // Falha de rede no refresh: a sessão continua; só esta requisição falha
            if (!(refreshError instanceof SessionExpiredError)) return Promise.reject(refreshError);

            tokenStorage.clearTokens();
            if (typeof window !== 'undefined') {
                const redirect = encodeURIComponent(window.location.pathname);
                // Fora do React: recarrega a página no login, limpando o estado em memória.
                // replace() também evita que "voltar" leve a uma tela que exige login.
                window.location.replace(`/login?redirect=${redirect}`);
            }
            return Promise.reject(error);
        }
    },
);