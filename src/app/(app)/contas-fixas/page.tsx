import { Suspense } from 'react';
import type { Metadata } from 'next';
import { RecurrencesView } from './recurrences-view';

export const metadata: Metadata = { title: 'Contas fixas | Capiconta' };

export default function ContasFixasPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <RecurrencesView />
        </Suspense>
    );
}