import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SimulatorsView } from './simulators-view';

export const metadata: Metadata = { title: 'Simuladores | Capiconta' };

export default function SimuladoresPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <SimulatorsView />
        </Suspense>
    );
}