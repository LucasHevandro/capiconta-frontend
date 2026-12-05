import { Suspense } from 'react';
import type { Metadata } from 'next';
import { InicioView } from './inicio-view';

export const metadata: Metadata = { title: 'Visão geral | Capiconta' };

export default function InicioPage() {
    return (
        <Suspense
            fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}
        >
            <InicioView />
        </Suspense>
    );
}