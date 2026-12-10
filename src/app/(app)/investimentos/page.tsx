import { Suspense } from 'react';
import type { Metadata } from 'next';
import { InvestmentsView } from './investments-view';

export const metadata: Metadata = { title: 'Investimentos | Capiconta' };

export default function InvestimentosPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <InvestmentsView />
        </Suspense>
    );
}