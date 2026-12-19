'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AccountSection } from './account-section';
import { ApiKeysSection } from './api-keys-section';
import { AccountsSection } from './accounts-section';
import { AppearanceSection } from './appearance-section';
import { CategoriesSection } from './categories-section';
import { RemindersSection } from './reminders-section';

const TABS = [
    { id: 'contas', label: 'Contas' },
    { id: 'categorias', label: 'Categorias' },
    { id: 'lembretes', label: 'Lembretes' },
    { id: 'aparencia', label: 'Aparência' },
    { id: 'integracoes', label: 'Integrações' },
    { id: 'conta', label: 'Minha conta' },
] as const;

type Tab = (typeof TABS)[number]['id'];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.id === value);

export function SettingsView() {
    const router = useRouter();
    // A aba fica no endereço (?aba=conta): o nome no menu abre direto em Minha conta
    const param = useSearchParams().get('aba');
    const tab: Tab = isTab(param) ? param : 'contas';
    const setTab = (next: Tab) => router.replace(next === 'contas' ? '/configuracoes' : `/configuracoes?aba=${next}`, { scroll: false });

    return (
        <main className="mx-auto flex max-w-[860px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Configurações</h1>

            {/* Rola na horizontal no celular: com 6 abas, não cabem todas */}
            <div
                role="tablist"
                aria-label="Seções"
                className="-mx-4 flex gap-1 overflow-x-auto border-b border-line-strong px-4 sm:mx-0 sm:px-0"
            >
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        role="tab"
                        type="button"
                        aria-selected={tab === t.id}
                        // Aberta pelo link (?aba=conta), a aba ativa pode estar fora da faixa no celular
                        ref={tab === t.id ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
                        onClick={() => setTab(t.id)}
                        className={cn(
                            '-mb-px h-[46px] shrink-0 border-b-[3px] px-4 text-[15px] whitespace-nowrap',
                            tab === t.id
                                ? 'border-brand font-semibold text-ink'
                                : 'border-transparent text-ink-soft hover:text-ink',
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === 'contas' && <AccountsSection />}
            {tab === 'categorias' && <CategoriesSection />}
            {tab === 'lembretes' && <RemindersSection />}
            {tab === 'aparencia' && <AppearanceSection />}
            {tab === 'integracoes' && <ApiKeysSection />}
            {tab === 'conta' && <AccountSection />}
        </main>
    );
}