import { describe, expect, it } from 'vitest';
import { getRedirectTarget } from './auth-routing';

/** FT1 do code review: depois do login, só caminhos internos (sem open redirect). */
describe('getRedirectTarget', () => {
    const target = (redirect?: string) =>
        getRedirectTarget(new URLSearchParams(redirect === undefined ? '' : { redirect }));

    it.each(['/lancamentos', '/cartoes?mes=2026-12', '/dividas/abc'])('aceita %s', (path) => {
        expect(target(path)).toBe(path);
    });

    it.each([
        undefined,
        '',
        'https://golpe.com',
        '//golpe.com',
        '/\\golpe.com', // o navegador trata "/\" como "//"
        'javascript:alert(1)',
    ])('recusa %p e vai para o início', (redirect) => {
        expect(target(redirect)).toBe('/inicio');
    });
});