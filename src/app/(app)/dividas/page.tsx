import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DebtsView } from './debts-view';

export const metadata: Metadata = { title: 'Dívidas | Capiconta' };

export default function DividasPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <DebtsView />
        </Suspense>
    );
}