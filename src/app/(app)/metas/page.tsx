import { Suspense } from 'react';
import type { Metadata } from 'next';
import { GoalsView } from './goals-view';

export const metadata: Metadata = { title: 'Metas | Capiconta' };

export default function MetasPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <GoalsView />
        </Suspense>
    );
}