'use client';

import { useState } from 'react';
import { useMonthlyReport } from '@/hooks/reports/use-reports';
import { formatBRL } from '@/lib/format';
import { monthComparison, percentChange } from '@/lib/reports';
import { cn } from '@/lib/utils';
import type { MonthlyReport } from '@/core/domain/report/report.types';
import { CategoryDot, Delta, LoadState, cardClass, compact, monthAbbr, monthName } from './shared';

const SHOWN = 8;

/** Entradas e saídas dos últimos 12 meses, e um mês comparado com o anterior. */
export function MonthlyReportView() {
    const report = useMonthlyReport(12);
    return (
        <LoadState isLoading={report.isLoading} error={report.error}>
            {report.data && <Monthly report={report.data} />}
        </LoadState>
    );
}

function Monthly({ report }: { report: MonthlyReport }) {
    const last = report.months.length - 1;
    const [selected, setSelected] = useState(last);
    const [showAll, setShowAll] = useState(false);
    const c = monthComparison(report, selected);
    const name = monthName(c.month);
    const prevName = c.previousMonth ? monthName(c.previousMonth) : null;
    const vsAverage = c.averageExpense !== null ? percentChange(c.expense, c.averageExpense) : null;
    const rows = showAll ? c.categories : c.categories.slice(0, SHOWN);

    return (
        <div className="flex flex-col gap-4 sm:gap-5">
            <section className={cardClass}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold">Entradas e saídas</h2>
                    <div className="flex gap-3 text-[13px] text-muted">
                        <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden className="size-2.5 rounded-[3px] bg-income" /> Entradas
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span aria-hidden className="size-2.5 rounded-[3px] bg-expense-bar" /> Saídas
                        </span>
                    </div>
                </div>
                <p className="text-[13px] text-muted">Toque num mês para comparar com o anterior.</p>
                <Bars report={report} selected={selected} onSelect={setSelected} />
            </section>

            <section className="grid gap-3 sm:grid-cols-3">
                <Stat label={`Entradas em ${name}`} value={c.income} diff={c.income - c.prevIncome} prev={prevName} moreIsBad={false} />
                <Stat label={`Saídas em ${name}`} value={c.expense} diff={c.expense - c.prevExpense} prev={prevName} moreIsBad />
                <Stat
                    label={c.balance >= 0 ? `Sobrou em ${name}` : `Faltou em ${name}`}
                    value={c.balance}
                    diff={c.balance - c.prevBalance}
                    prev={prevName}
                    moreIsBad={false}
                    dark
                />
            </section>

            {vsAverage !== null && Math.abs(vsAverage) >= 1 && (
                <p className="rounded-xl bg-info-bg px-4 py-3 text-sm text-info-ink">
                    Em {name} você gastou <strong>{Math.abs(vsAverage).toLocaleString('pt-BR')}% {vsAverage > 0 ? 'a mais' : 'a menos'}</strong>{' '}
                    que a média dos meses anteriores ({formatBRL(c.averageExpense ?? 0)}).
                </p>
            )}

            <section className={cardClass}>
                <h2 className="font-display text-lg font-semibold">
                    Gastos por categoria{prevName ? `: ${name} × ${prevName}` : ''}
                </h2>
                {rows.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">Nenhum gasto pago em {name}.</p>
                ) : (
                    <ul className="mt-2">
                        {rows.map((r) => (
                            <li key={r.category?.id ?? 'sem'} className="flex items-center gap-2.5 border-b border-divider py-2.5 last:border-b-0">
                                <CategoryDot color={r.category?.color} />
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-[15px]">{r.category?.name ?? 'Sem categoria'}</div>
                                    {prevName && (
                                        <div className="text-xs text-muted tabular-nums">
                                            {prevName}: {formatBRL(r.previous)}
                                        </div>
                                    )}
                                </div>
                                <div className="text-right">
                                    <div className="font-medium tabular-nums">{formatBRL(r.current)}</div>
                                    {prevName && (
                                        <div className="text-xs">
                                            <Delta value={r.diff} />
                                        </div>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
                {c.categories.length > SHOWN && (
                    <button
                        type="button"
                        onClick={() => setShowAll((v) => !v)}
                        className="mt-1 min-h-11 text-sm font-semibold text-brand hover:text-brand-strong"
                    >
                        {showAll ? 'Mostrar menos' : `Ver todas (${c.categories.length})`}
                    </button>
                )}
            </section>
        </div>
    );
}

function Stat({
    label,
    value,
    diff,
    prev,
    moreIsBad,
    dark,
}: {
    label: string;
    value: number;
    diff: number;
    prev: string | null;
    moreIsBad: boolean;
    dark?: boolean;
}) {
    return (
        <div className={cn('rounded-2xl p-4', dark ? 'bg-forest text-white' : 'border border-line bg-surface')}>
            <p className={cn('text-[13px]', dark ? 'text-forest-muted' : 'text-muted')}>{label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{formatBRL(value)}</p>
            {prev && (
                <p className={cn('mt-0.5 text-[13px]', dark ? 'text-forest-text' : 'text-muted')}>
                    {dark ? (
                        <span className="tabular-nums">
                            {diff >= 0 ? '+' : '−'} {formatBRL(Math.abs(diff))}
                        </span>
                    ) : (
                        <Delta value={diff} moreIsBad={moreIsBad} />
                    )}{' '}
                    que em {prev}
                </p>
            )}
        </div>
    );
}

/** Barras de entradas e saídas por mês; cada mês é um botão que escolhe a comparação. */
function Bars({ report, selected, onSelect }: { report: MonthlyReport; selected: number; onSelect: (i: number) => void }) {
    const income = report.income.map(Number);
    const expense = report.expense.map(Number);
    const max = Math.max(...income, ...expense, 1);

    return (
        <div className="mt-3 flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-muted tabular-nums">
                <span>{compact(max)}</span>
            </div>
            <div className="grid h-44 grid-flow-col items-end gap-1 border-b border-line sm:gap-2" style={{ gridAutoColumns: 'minmax(0, 1fr)' }}>
                {report.months.map((m, i) => (
                    <button
                        key={m}
                        type="button"
                        onClick={() => onSelect(i)}
                        aria-pressed={i === selected}
                        aria-label={`${monthName(m)}: entradas ${formatBRL(income[i])}, saídas ${formatBRL(expense[i])}`}
                        className={cn(
                            'flex h-full items-end justify-center gap-0.5 rounded-t-lg px-0.5 pt-1',
                            i === selected ? 'bg-chip' : 'hover:bg-hover',
                        )}
                    >
                        <span className="w-full max-w-3.5 rounded-t bg-income" style={{ height: `${(income[i] / max) * 100}%` }} />
                        <span className="w-full max-w-3.5 rounded-t bg-expense-bar" style={{ height: `${(expense[i] / max) * 100}%` }} />
                    </button>
                ))}
            </div>
            <div className="grid grid-flow-col gap-1 sm:gap-2" style={{ gridAutoColumns: 'minmax(0, 1fr)' }} aria-hidden>
                {report.months.map((m, i) => (
                    <span key={m} className={cn('text-center text-[11px]', i === selected ? 'font-semibold text-ink' : 'text-muted')}>
                        {monthAbbr(m)}
                    </span>
                ))}
            </div>
        </div>
    );
}