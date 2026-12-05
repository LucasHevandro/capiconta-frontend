/** Destino após o login, aceitando só caminhos internos (evita open redirect). */
export function getRedirectTarget(
    params: URLSearchParams | null | undefined,
    fallback = '/inicio',
): string {
    const redirect = params?.get('redirect')?.trim();
    if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//')) {
        return fallback;
    }
    return redirect;
}