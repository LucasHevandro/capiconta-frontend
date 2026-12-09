'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { AccountsSection } from './accounts-section';
import { AppearanceSection } from './appearance-section';
import { CategoriesSection } from './categories-section';
import { RemindersSection } from './reminders-section';

const TABS = [
    { id: 'contas', label: 'Contas' },
    { id: 'categorias', label: 'Categorias' },
    { id: 'lembretes', label: 'Lembretes' },
    { id: 'aparencia', label: 'Aparência' },
] as const;

type Tab = (typeof TABS)[number]['id'];

export function SettingsView() {
    const [tab, setTab] = useState<Tab>('contas');

    return (
        <main className="mx-auto flex max-w-[860px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Configurações</h1>

            <div role="tablist" aria-label="Seções" className="flex gap-1 border-b border-line-strong">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        role="tab"
                        type="button"
                        aria-selected={tab === t.id}
                        onClick={() => setTab(t.id)}
                        className={cn(
                            '-mb-px h-[46px] border-b-[3px] px-4 text-[15px]',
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
        </main>
    );
}