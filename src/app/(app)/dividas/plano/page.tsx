import { Suspense } from 'react';
import type { Metadata } from 'next';
import { PayoffPlanView } from './payoff-plan-view';

export const metadata: Metadata = { title: 'Plano de quitação | Capiconta' };

export default function PlanoQuitacaoPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <PayoffPlanView />
        </Suspense>
    );
}