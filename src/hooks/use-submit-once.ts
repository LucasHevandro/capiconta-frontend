'use client';

import { useCallback, useRef } from 'react';

/**
 * Impede envio duplo. O isPending da mutação só muda no render seguinte: um duplo clique
 * rápido passava pelos dois cliques antes de o botão desabilitar (pagamento em dobro).
 *
 * Uso: submitOnce((release) => pay.mutate(dados, { onSuccess: onClose, onSettled: release }))
 */
export function useSubmitOnce() {
    const busy = useRef(false);

    return useCallback((send: (release: () => void) => void) => {
        if (busy.current) return;
        busy.current = true;
        send(() => {
            busy.current = false;
        });
    }, []);
}