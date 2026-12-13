'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MonthlyReportView } from './monthly-report';
import { NetWorthReportView } from './net-worth-report';
import { YearReportView } from './year-report';

const TABS = [
    { id: 'mes', label: 'Mês a mês' },
    { id: 'patrimonio', label: 'Patrimônio' },
    { id: 'ano', label: 'Ano' },
] as const;

type Tab = (typeof TABS)[number]['id'];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.id === value);

/** Relatórios: como os meses se comparam, como o patrimônio evolui e o resumo do ano. */
export function ReportsView() {
    const router = useRouter();
    const param = useSearchParams().get('aba');
    const tab: Tab = isTab(param) ? param : 'mes';
    const setTab = (next: Tab) => router.replace(`/relatorios?aba=${next}`, { scroll: false });

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header>
                <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Relatórios</h1>
                <p className="text-sm text-muted sm:text-[15px]">O que já aconteceu: só lançamentos pagos entram aqui.</p>
            </header>

            <div role="tablist" aria-label="Relatórios" className="flex gap-1 overflow-x-auto border-b border-line-strong">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        id={`tab-${t.id}`}
                        role="tab"
                        type="button"
                        aria-selected={tab === t.id}
                        aria-controls="relatorio"
                        onClick={() => setTab(t.id)}
                        className={cn(
                            '-mb-px h-[46px] shrink-0 border-b-[3px] px-4 text-[15px] whitespace-nowrap',
                            tab === t.id ? 'border-brand font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink',
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div id="relatorio" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                {tab === 'mes' && <MonthlyReportView />}
                {tab === 'patrimonio' && <NetWorthReportView />}
                {tab === 'ano' && <YearReportView />}
            </div>
        </main>
    );
}