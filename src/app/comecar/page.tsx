import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OnboardingView } from './onboarding-view';

export const metadata: Metadata = { title: 'Começar | Capiconta' };

export default function ComecarPage() {
    return (
        // A tela lê o mês atual (new Date) ao renderizar: com Cache Components, isso precisa de Suspense
        <Suspense fallback={<p className="px-4 pt-7 text-muted">Carregando…</p>}>
            <OnboardingView />
        </Suspense>
    );
}