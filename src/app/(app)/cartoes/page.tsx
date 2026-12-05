import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CardsView } from './cards-view';

export const metadata: Metadata = { title: 'Cartões | Capiconta' };

export default function CartoesPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <CardsView />
        </Suspense>
    );
}