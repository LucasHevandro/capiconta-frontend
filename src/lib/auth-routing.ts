const BASE = 'https://capiconta.local';

/**
 * Destino após o login, aceitando só caminhos internos (evita open redirect).
 * Resolve o endereço como o navegador faria: "/\golpe.com" passava pela checagem de
 * "começa com / e não com //", mas o navegador trata a barra invertida como "//" e saía do app.
 */
export function getRedirectTarget(
    params: URLSearchParams | null | undefined,
    fallback = '/inicio',
): string {
    const redirect = params?.get('redirect')?.trim();
    if (!redirect || !redirect.startsWith('/')) return fallback;

    try {
        const url = new URL(redirect, BASE);
        if (url.origin !== BASE) return fallback;
        return url.pathname + url.search + url.hash;
    } catch {
        return fallback;
    }
}