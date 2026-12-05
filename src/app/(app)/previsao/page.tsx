import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ForecastView } from './forecast-view';

export const metadata: Metadata = { title: 'Previsão | Capiconta' };

export default function PrevisaoPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <ForecastView />
        </Suspense>
    );
}