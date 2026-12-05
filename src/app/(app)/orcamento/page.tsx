import { Suspense } from 'react';
import type { Metadata } from 'next';
import { BudgetView } from './budget-view';

export const metadata: Metadata = { title: 'Orçamento | Capiconta' };

export default function OrcamentoPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <BudgetView />
        </Suspense>
    );
}