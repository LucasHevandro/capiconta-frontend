import type { ITokenStorage } from './token-storage.interface';

export const ACCESS_KEY = 'cc_access_token';
export const REFRESH_KEY = 'cc_refresh_token';

/** Segundos até o `exp` do JWT, para o cookie expirar junto com o token. */
function secondsUntilExpiry(token: string): number | null {
    try {
        const payload = token.split('.')[1];
        const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        const { exp } = JSON.parse(json) as { exp?: number };
        if (typeof exp !== 'number') return null;
        const left = exp - Math.floor(Date.now() / 1000);
        return left > 0 ? left : null;
    } catch {
        return null;
    }
}

/**
 * Tokens no localStorage, com cópia em cookie para o proxy.ts (que roda
 * no servidor e não lê localStorage) saber se existe sessão.
 */
export class LocalStorageTokenAdapter implements ITokenStorage {
    getAccessToken() {
        if (typeof window === 'undefined') return null;
        return localStorage.getItem(ACCESS_KEY);
    }

    getRefreshToken() {
        if (typeof window === 'undefined') return null;
        return localStorage.getItem(REFRESH_KEY);
    }

    setTokens(accessToken: string, refreshToken: string) {
        if (typeof window === 'undefined') return;
        localStorage.setItem(ACCESS_KEY, accessToken);
        localStorage.setItem(REFRESH_KEY, refreshToken);

        const accessAge = secondsUntilExpiry(accessToken) ?? 60 * 15;
        const refreshAge = secondsUntilExpiry(refreshToken) ?? 60 * 60 * 24 * 7;
        document.cookie = `${ACCESS_KEY}=${accessToken}; path=/; Secure; SameSite=Lax; max-age=${accessAge}`;
        document.cookie = `${REFRESH_KEY}=${refreshToken}; path=/; Secure; SameSite=Lax; max-age=${refreshAge}`;
    }

    clearTokens() {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
        document.cookie = `${ACCESS_KEY}=; path=/; max-age=0`;
        document.cookie = `${REFRESH_KEY}=; path=/; max-age=0`;
    }
}