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

let refreshing: Promise<string> | null = null;

/** Um único refresh por vez; requisições paralelas esperam a mesma promessa. */
function refreshAccessToken(): Promise<string> {
    refreshing ??= (async () => {
        const refreshToken = tokenStorage.getRefreshToken();
        if (!refreshToken) throw new Error('Sem refresh token');

        const { data } = await axios.post<{
            accessToken: string;
            refreshToken: string;
        }>(
            `${API_URL}/auth/refresh`,
            {},
            { headers: { Authorization: `Bearer ${refreshToken}` } },
        );

        tokenStorage.setTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
    })().finally(() => {
        refreshing = null;
    });

    return refreshing;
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
            const accessToken = await refreshAccessToken();
            original.headers.Authorization = `Bearer ${accessToken}`;
            return apiClient(original);
        } catch {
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