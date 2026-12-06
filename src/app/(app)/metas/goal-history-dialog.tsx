'use client';

import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useGoal, useRemoveContribution } from '@/hooks/goals/use-goals';
import { formatBRL, formatDayMonth } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';

interface Props {
    goalId: string;
    title: string;
    onClose: () => void;
}

export function GoalHistoryDialog({ goalId, title, onClose }: Props) {
    const goal = useGoal(goalId);
    const remove = useRemoveContribution();
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const contributions = goal.data?.contributions ?? [];

    return (
        <Dialog open title={`Histórico · ${title}`} onClose={onClose}>
            {goal.isLoading && <p className="text-muted">Carregando…</p>}
            {goal.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(goal.error, 'Não foi possível carregar o histórico')}
                </p>
            )}

            {goal.data && contributions.length === 0 && (
                <p className="py-4 text-center text-muted">Nenhum aporte ainda.</p>
            )}

            {contributions.length > 0 && (
                <ul className="text-[15px]">
                    {contributions.map((c) => {
                        const deposit = c.kind === 'DEPOSIT';
                        return (
                            <li key={c.id} className="border-t border-divider py-2.5 first:border-t-0">
                                <div className="flex items-center gap-3">
                                    <span className="w-11 shrink-0 text-sm text-muted tabular-nums">{formatDayMonth(c.date)}</span>
                                    <span className="min-w-0 flex-1">
                                        {deposit ? 'Guardado' : 'Retirado'}
                                        <span className="block truncate text-[13px] text-muted">
                                            {[
                                                c.otherAccount && (deposit ? `de ${c.otherAccount.name}` : `para ${c.otherAccount.name}`),
                                                !c.transactionId && 'só registro',
                                                c.note,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </span>
                                    </span>
                                    <span className={cn('font-medium whitespace-nowrap tabular-nums', deposit ? 'text-brand' : 'text-expense')}>
                                        {deposit ? '+ ' : '− '}
                                        {formatBRL(c.amount)}
                                    </span>
                                </div>
                                {confirmId === c.id ? (
                                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-2.5 text-sm text-danger-ink">
                                        <span className="flex-1">
                                            {c.transactionId ? 'Desfazer apaga a transferência junto.' : 'Desfazer este registro?'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setConfirmId(null)}
                                            className="h-9 rounded-lg px-2.5 hover:bg-surface/60"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={remove.isPending}
                                            onClick={() =>
                                                remove.mutate(
                                                    { id: goalId, contributionId: c.id },
                                                    { onSuccess: () => setConfirmId(null) },
                                                )
                                            }
                                            className="h-9 rounded-lg bg-expense px-2.5 font-semibold text-white disabled:opacity-50"
                                        >
                                            {remove.isPending ? 'Desfazendo…' : 'Desfazer'}
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setConfirmId(c.id)}
                                        className="mt-1 ml-14 text-[13px] font-medium text-expense hover:underline"
                                    >
                                        Desfazer
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            {remove.error && (
                <p role="alert" className={cn(errorAlertClass, 'mt-3')}>
                    {getErrorMessage(remove.error, 'Não foi possível desfazer')}
                </p>
            )}
        </Dialog>
    );
}