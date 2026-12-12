'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PayoffPlanView } from '../dividas/plano/payoff-plan-view';
import { GoalSimulator } from './goal-simulator';
import { InvestmentSimulator } from './investment-simulator';

const TABS = [
    { id: 'dividas', label: 'Dívidas' },
    { id: 'investir', label: 'Investir' },
    { id: 'meta', label: 'Meta' },
] as const;

type Tab = (typeof TABS)[number]['id'];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.id === value);

/** Simuladores: quitar dívidas, investir e quanto guardar para uma meta. Nada aqui é gravado. */
export function SimulatorsView() {
    const router = useRouter();
    // A aba fica no endereço (?aba=dividas): o botão "Plano de quitação" abre direto nela
    const param = useSearchParams().get('aba');
    const tab: Tab = isTab(param) ? param : 'investir';
    const setTab = (next: Tab) => router.replace(`/simuladores?aba=${next}`, { scroll: false });

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header>
                <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Simuladores</h1>
                <p className="text-sm text-muted sm:text-[15px]">Faça as contas antes de decidir. Nada aqui é gravado.</p>
            </header>

            <div role="tablist" aria-label="Simuladores" className="flex gap-1 border-b border-line-strong">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        id={`tab-${t.id}`}
                        role="tab"
                        type="button"
                        aria-selected={tab === t.id}
                        aria-controls="simulador"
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

            <div id="simulador" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                {tab === 'dividas' && <PayoffPlanView embedded />}
                {tab === 'investir' && <InvestmentSimulator />}
                {tab === 'meta' && <GoalSimulator />}
            </div>
        </main>
    );
}