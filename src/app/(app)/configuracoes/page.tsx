import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SettingsView } from './settings-view';

export const metadata: Metadata = { title: 'Configurações | Capiconta' };

export default function ConfiguracoesPage() {
    return (
        <Suspense fallback={<p className="px-4 pt-7 text-muted sm:px-8 lg:px-10">Carregando…</p>}>
            <SettingsView />
        </Suspense>
    );
}