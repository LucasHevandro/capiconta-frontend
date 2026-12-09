'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { REFRESH_KEY } from '@/infrastructure/http/local-storage-token.adapter';

/** Telas abertas sem login: não precisam reagir ao logout de outra aba. */
const AUTH_ROUTES = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha'];
const GUEST_ONLY = ['/login', '/cadastro'];

/**
 * Mantém as abas em sincronia com a sessão (o evento storage só chega às OUTRAS abas):
 * - saiu (ou a sessão caiu) noutra aba: limpa os dados em memória e vai para o login;
 * - entrou noutra aba enquanto esta mostra o login: segue para o app.
 */
export function SessionSync() {
    const queryClient = useQueryClient();

    useEffect(() => {
        function onStorage(event: StorageEvent) {
            // key null = localStorage.clear()
            if (event.key !== REFRESH_KEY && event.key !== null) return;
            const { pathname } = window.location;

            const loggedOut = event.key === null || event.newValue === null;
            if (loggedOut) {
                if (AUTH_ROUTES.includes(pathname)) return;
                queryClient.clear();
                window.location.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
                return;
            }

            const loggedIn = event.oldValue === null;
            if (loggedIn && GUEST_ONLY.includes(pathname)) {
                window.location.replace('/inicio');
            }
        }

        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [queryClient]);

    return null;
}