'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { History, Minus, Pencil, Plus, Target } from 'lucide-react';
import { useGoals, useUpdateGoal } from '@/hooks/goals/use-goals';
import { formatBRL, monthShort } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import { readSimulatedGoal, type SimulatedGoal } from '@/lib/goal-from-simulation';
import { GoalProgressBar, TONE_CLASS, goalColor, goalStatusLine } from '@/components/goal/goal-progress';
import type { Goal, GoalContributionKind } from '@/core/domain/goal/goal.types';
import { GoalFormDialog } from './goal-form-dialog';
import { ContributionDialog } from './contribution-dialog';
import { GoalHistoryDialog } from './goal-history-dialog';

type DialogState =
    | { type: 'form'; goal: Goal | null; preset?: 'emergency'; simulated?: SimulatedGoal }
    | { type: 'contribute'; goal: Goal; kind: GoalContributionKind }
    | { type: 'history'; goal: Goal }
    | null;

export function GoalsView() {
    const [showArchived, setShowArchived] = useState(false);
    const searchParams = useSearchParams();
    const router = useRouter();
    // Veio do simulador ("Criar esta meta"): já abre a meta nova preenchida
    const [dialog, setDialog] = useState<DialogState>(() => {
        const simulated = readSimulatedGoal(new URLSearchParams(searchParams.toString()));
        return simulated ? { type: 'form', goal: null, simulated } : null;
    });

    // Tira os parâmetros do endereço: recarregar a página não abre a meta de novo
    useEffect(() => {
        if (searchParams.get('nova')) router.replace('/metas', { scroll: false });
    }, [searchParams, router]);
    // Vêm todas, arquivadas inclusive: são poucas, e assim o link só aparece quando há arquivadas
    const goals = useGoals(true);

    const active = goals.data?.filter((g) => g.status === 'ACTIVE') ?? [];
    const completed = goals.data?.filter((g) => g.status === 'COMPLETED') ?? [];
    const archived = goals.data?.filter((g) => g.status === 'ARCHIVED') ?? [];
    const totalSaved = active.reduce((s, g) => s + Number(g.saved), 0);
    const totalTarget = active.reduce((s, g) => s + Number(g.targetAmount), 0);
    const hasEmergency = [...active, ...completed].some((g) => /reserva|emerg/i.test(g.name));

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Metas</h1>
                    {active.length > 0 && (
                        <p className="text-sm text-muted sm:text-[15px]">
                            {formatBRL(totalSaved)} guardados de {formatBRL(totalTarget)} nas metas ativas
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => setDialog({ type: 'form', goal: null })}
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
                >
                    <Plus className="size-5" aria-hidden />
                    Nova meta
                </button>
            </header>

            {goals.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(goals.error, 'Não foi possível carregar as metas')}
                </p>
            )}
            {goals.isLoading && <p className="text-muted">Carregando…</p>}

            {goals.data && active.length === 0 && completed.length === 0 && (
                <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-10 text-center">
                    <Target className="size-8 text-muted" aria-hidden />
                    <h2 className="font-display text-xl font-semibold">Nenhuma meta ainda</h2>
                    <p className="max-w-md text-sm text-muted">
                        Defina quanto quer juntar e até quando. O app mostra quanto guardar por mês e quando você chega lá
                        no ritmo atual.
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center gap-2.5">
                        {!hasEmergency && (
                            <button
                                type="button"
                                onClick={() => setDialog({ type: 'form', goal: null, preset: 'emergency' })}
                                className="h-11 rounded-xl bg-primary px-4 font-medium text-primary-ink hover:bg-primary-hover"
                            >
                                Começar pela reserva de emergência
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setDialog({ type: 'form', goal: null })}
                            className="h-11 rounded-xl border border-field px-4 font-medium hover:border-brand-strong"
                        >
                            Outra meta
                        </button>
                    </div>
                </section>
            )}

            {active.length > 0 && (
                <section aria-label="Metas ativas" className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3.5">
                    {active.map((g) => (
                        <GoalCard
                            key={g.id}
                            goal={g}
                            onContribute={(kind) => setDialog({ type: 'contribute', goal: g, kind })}
                            onHistory={() => setDialog({ type: 'history', goal: g })}
                            onEdit={() => setDialog({ type: 'form', goal: g })}
                        />
                    ))}
                </section>
            )}

            {completed.length > 0 && (
                <section className="rounded-2xl border border-line bg-surface p-5">
                    <h2 className="font-display text-xl font-semibold">Concluídas</h2>
                    <ul className="mt-1">
                        {completed.map((g) => (
                            <SimpleGoalRow key={g.id} goal={g} onOpen={() => setDialog({ type: 'form', goal: g })} />
                        ))}
                    </ul>
                </section>
            )}

            {showArchived && archived.length > 0 && (
                <section className="rounded-2xl border border-line bg-surface p-5">
                    <h2 className="font-display text-xl font-semibold text-muted">Arquivadas</h2>
                    <ul className="mt-1">
                        {archived.map((g) => (
                            <SimpleGoalRow key={g.id} goal={g} onOpen={() => setDialog({ type: 'form', goal: g })} />
                        ))}
                    </ul>
                </section>
            )}

            {archived.length > 0 && (
                <button
                    type="button"
                    onClick={() => setShowArchived((v) => !v)}
                    aria-expanded={showArchived}
                    className="min-h-11 self-start text-sm font-medium text-muted hover:text-brand"
                >
                    {showArchived ? 'Esconder arquivadas' : `Mostrar arquivadas (${archived.length})`}
                </button>
            )}

            {dialog?.type === 'form' && (
                <GoalFormDialog
                    key={dialog.goal?.id ?? `new-${dialog.preset ?? ''}`}
                    goal={dialog.goal}
                    preset={dialog.preset}
                    initialTarget={dialog.simulated?.target || undefined}
                    initialDate={dialog.simulated?.targetDate}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog?.type === 'contribute' && (
                <ContributionDialog goal={dialog.goal} initialKind={dialog.kind} onClose={() => setDialog(null)} />
            )}
            {dialog?.type === 'history' && (
                <GoalHistoryDialog goalId={dialog.goal.id} title={dialog.goal.name} onClose={() => setDialog(null)} />
            )}
        </main>
    );
}

function GoalCard({
    goal,
    onContribute,
    onHistory,
    onEdit,
}: {
    goal: Goal;
    onContribute: (kind: GoalContributionKind) => void;
    onHistory: () => void;
    onEdit: () => void;
}) {
    const update = useUpdateGoal();
    const line = goalStatusLine(goal);
    const saved = Number(goal.saved);

    return (
        <article className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-[18px]">
            <div className="flex items-start gap-2.5">
                <span className="mt-1 h-7 w-1.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25" style={{ background: goalColor(goal.color) }} aria-hidden />
                <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-lg font-semibold">{goal.name}</h2>
                    <p className="text-[13px] text-muted">
                        {goal.targetDate ? `até ${monthShort(goal.targetDate.slice(0, 7))}` : 'sem data'}
                        {goal.account
                            ? ` · guardado na ${goal.account.name}`
                            : goal.investments?.length
                                ? ' · em investimentos'
                                : ' · sem conta ligada'}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onEdit}
                    aria-label={`Editar ${goal.name}`}
                    className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-ground hover:text-ink"
                >
                    <Pencil className="size-4" aria-hidden />
                </button>
            </div>

            <div>
                <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-[26px] font-semibold tabular-nums">{formatBRL(saved)}</span>
                    <span className="text-sm text-muted tabular-nums">
                        {goal.percent}% de {formatBRL(goal.targetAmount)}
                    </span>
                </div>
                <GoalProgressBar goal={goal} className="mt-1.5" />
            </div>

            {goal.investments && goal.investments.length > 0 && (
                <div className="rounded-xl bg-ground px-3 py-2.5 text-[13px]">
                    <div className="flex justify-between gap-3">
                        <span className="text-muted">Em investimentos</span>
                        <span className="font-medium tabular-nums">{formatBRL(goal.investedValue ?? 0)}</span>
                    </div>
                    <ul className="mt-1 flex flex-col gap-0.5">
                        {goal.investments.map((i) => (
                            <li key={i.id} className="flex justify-between gap-3">
                                <Link href="/investimentos" className="truncate font-medium hover:text-brand">
                                    {i.name}
                                </Link>
                                <span className="text-muted tabular-nums">{formatBRL(i.value)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="text-[13px]">
                {!goal.reached && (
                    <p className="text-muted">
                        Falta {formatBRL(goal.remaining)}
                        {goal.monthlyNeeded && goal.monthsLeft !== null && goal.monthsLeft > 0 &&
                            ` · guarde ${formatBRL(goal.monthlyNeeded)}/mês por ${goal.monthsLeft} ${goal.monthsLeft === 1 ? 'mês' : 'meses'}`}
                        {goal.monthsLeft === 0 && ' · a data já passou'}
                    </p>
                )}
                <p className={cn('mt-0.5 font-medium', TONE_CLASS[line.tone])}>{line.text}</p>
            </div>

            {goal.reached && (
                <button
                    type="button"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ id: goal.id, input: { status: 'COMPLETED' } })}
                    className="h-11 rounded-xl bg-lime font-semibold text-forest hover:brightness-95 disabled:opacity-50"
                >
                    Concluir meta
                </button>
            )}

            <div className="mt-auto grid grid-cols-[1fr_auto_auto] gap-2">
                <button
                    type="button"
                    onClick={() => onContribute('DEPOSIT')}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary font-medium text-primary-ink hover:bg-primary-hover"
                >
                    <Plus className="size-4" aria-hidden />
                    Guardar
                </button>
                <button
                    type="button"
                    onClick={() => onContribute('WITHDRAW')}
                    disabled={saved <= 0}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-field px-3 font-medium hover:border-brand-strong disabled:opacity-40"
                >
                    <Minus className="size-4" aria-hidden />
                    Retirar
                </button>
                <button
                    type="button"
                    onClick={onHistory}
                    aria-label="Histórico de aportes"
                    className="grid size-11 place-items-center rounded-xl border border-field hover:border-brand-strong"
                >
                    <History className="size-4" aria-hidden />
                </button>
            </div>
        </article>
    );
}

function SimpleGoalRow({ goal, onOpen }: { goal: Goal; onOpen: () => void }) {
    return (
        <li className="border-t border-divider first:border-t-0">
            <button type="button" onClick={onOpen} className="flex min-h-12 w-full items-center gap-3 py-2 text-left hover:text-brand">
                <span className="size-2.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25" style={{ background: goalColor(goal.color) }} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{goal.name}</span>
                <span className="text-sm text-muted tabular-nums">
                    {formatBRL(goal.saved)} de {formatBRL(goal.targetAmount)}
                </span>
            </button>
        </li>
    );
}