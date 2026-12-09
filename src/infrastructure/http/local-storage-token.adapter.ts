import type { ITokenStorage } from './token-storage.interface';

export const ACCESS_KEY = 'cc_access_token';
export const REFRESH_KEY = 'cc_refresh_token';

/**
 * Cookie que só diz ao proxy.ts (que roda no servidor e não lê o localStorage) que existe
 * uma sessão. Não carrega token: antes o refresh token ia num cookie legível por script
 * e em toda requisição à Vercel.
 */
export const SESSION_COOKIE = 'cc_session';

/** Cookies das versões antigas, que levavam os tokens. Apagados no próximo login ou renovação. */
const LEGACY_COOKIES = [ACCESS_KEY, REFRESH_KEY];

/** Segundos até o `exp` do JWT, para o cookie expirar junto com a sessão. */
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

function expireCookie(name: string) {
    document.cookie = `${name}=; path=/; max-age=0`;
}

/** Tokens no localStorage; um cookie sem conteúdo sensível marca que há sessão. */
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

        const sessionAge = secondsUntilExpiry(refreshToken) ?? 60 * 60 * 24 * 7;
        document.cookie = `${SESSION_COOKIE}=1; path=/; Secure; SameSite=Lax; max-age=${sessionAge}`;
        LEGACY_COOKIES.forEach(expireCookie);
    }

    clearTokens() {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
        expireCookie(SESSION_COOKIE);
        LEGACY_COOKIES.forEach(expireCookie);
    }
}