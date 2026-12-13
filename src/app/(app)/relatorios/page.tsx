import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ReportsView } from './reports-view';

export const metadata: Metadata = { title: 'Relatórios | Capiconta' };

export default function RelatoriosPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <ReportsView />
        </Suspense>
    );
}