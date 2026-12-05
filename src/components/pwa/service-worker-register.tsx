'use client';

import { useEffect } from 'react';

/** Registra o service worker só em produção, para não atrapalhar o next dev. */
export function ServiceWorkerRegister() {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) {
            return;
        }
        navigator.serviceWorker
            .register('/sw.js', { scope: '/', updateViaCache: 'none' })
            .catch((err: unknown) => console.error('Falha ao registrar o service worker', err));
    }, []);

    return null;
}