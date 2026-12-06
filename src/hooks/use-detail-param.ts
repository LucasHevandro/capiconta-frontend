'use client';

import { useCallback, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** Abaixo do lg, lista e detalhe viram telas separadas. */
const STACKED_QUERY = '(max-width: 1023px)';

/**
 * Item escolhido numa tela de lista + detalhe, guardado na URL (?param=id).
 *
 * - Computador: lista e detalhe lado a lado; escolher só troca o parâmetro (sem histórico).
 * - Celular: escolher abre o detalhe como uma tela nova (entra no histórico), então o
 *   "voltar" do celular volta para a lista. `close` faz o mesmo pelo botão da tela.
 */
export function useDetailParam(param: string) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const value = searchParams.get(param);
    // O detalhe foi aberto a partir da lista nesta visita: dá para voltar pelo histórico
    const pushedRef = useRef(false);

    const urlWith = useCallback(
        (id: string | null) => {
            const params = new URLSearchParams(searchParams);
            if (id) params.set(param, id);
            else params.delete(param);
            const query = params.toString();
            return query ? `${pathname}?${query}` : pathname;
        },
        [param, pathname, searchParams],
    );

    const open = useCallback(
        (id: string) => {
            if (window.matchMedia(STACKED_QUERY).matches) {
                pushedRef.current = true;
                router.push(urlWith(id));
            } else {
                router.replace(urlWith(id), { scroll: false });
            }
        },
        [router, urlWith],
    );

    /** Troca o item sem abrir uma tela nova (ex.: ir para o acordo de uma renegociação). */
    const replace = useCallback((id: string) => router.replace(urlWith(id), { scroll: false }), [router, urlWith]);

    const close = useCallback(() => {
        if (pushedRef.current) {
            pushedRef.current = false;
            router.back();
        } else {
            // Chegou direto no detalhe (link ou recarregou a página)
            router.replace(urlWith(null));
        }
    }, [router, urlWith]);

    return { value, open, replace, close };
}