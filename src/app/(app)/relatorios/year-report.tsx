'use client';

import { useState } from 'react';
import { useYearReport } from '@/hooks/reports/use-reports';
import { currentMonth, formatBRL } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ReportCategory, YearReport } from '@/core/domain/report/report.types';
import { CategoryDot, Chips, LoadState, cardClass } from './shared';

/** O ano inteiro: quanto entrou e saiu, por categoria, e o que ajuda a conferir a declaração do IR. */
export function YearReportView() {
    const thisYear = Number(currentMonth().slice(0, 4));
    const [year, setYear] = useState(thisYear);
    const report = useYearReport(year);
    const options = [thisYear, thisYear - 1, thisYear - 2].map((y) => ({ value: y, label: String(y) }));

    return (
        <div className="flex flex-col gap-4 sm:gap-5">
            <Chips label="Ano" options={options} value={year} onChange={setYear} />
            <LoadState isLoading={report.isLoading} error={report.error}>
                {report.data && <Year report={report.data} />}
            </LoadState>
        </div>
    );
}

function Year({ report }: { report: YearReport }) {
    const income = Number(report.income);
    const expense = Number(report.expense);
    const balance = income - expense;
    const { payslip, investmentIncome } = report;

    return (
        <>
            <section className="grid gap-3 sm:grid-cols-3">
                <Total label={`Entradas em ${report.year}`} value={income} />
                <Total label={`Saídas em ${report.year}`} value={expense} />
                <Total label={balance >= 0 ? 'Sobrou no ano' : 'Faltou no ano'} value={balance} dark />
            </section>

            <section className={cardClass}>
                <h2 className="font-display text-lg font-semibold">Para conferir a declaração do IR</h2>
                <p className="mt-0.5 text-[13px] text-muted">
                    Somas do que você registrou no Capiconta em {report.year}. Os valores oficiais são os dos informes de
                    rendimentos da empresa, do banco e da corretora: use estes para conferir, não no lugar deles.
                </p>
                <dl className="mt-2">
                    <Line
                        label="Salário bruto"
                        hint={payslip.count > 0 ? `${payslip.count} ${payslip.count === 1 ? 'holerite' : 'holerites'}` : 'nenhum holerite recebido no app'}
                        value={payslip.gross}
                    />
                    <Line label="INSS descontado" value={payslip.inss} />
                    <Line label="IR retido na fonte" value={payslip.irrf} />
                    <Line label="Dividendos recebidos" value={investmentIncome.dividends} />
                    <Line label="Juros sobre capital próprio (JCP)" value={investmentIncome.jcp} />
                    <Line label="Rendimentos de fundos imobiliários" value={investmentIncome.reits} />
                </dl>
                <p className="mt-3 text-[13px] text-muted">
                    Na declaração completa, gastos com saúde e educação podem ser deduzidos: confira essas categorias na lista abaixo.
                </p>
            </section>

            <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
                <CategoryList title="Gastos por categoria" rows={report.expenseByCategory} total={expense} empty="Nenhum gasto pago no ano." />
                <CategoryList title="Entradas por categoria" rows={report.incomeByCategory} total={income} empty="Nenhuma entrada no ano." />
            </div>
        </>
    );
}

function Total({ label, value, dark }: { label: string; value: number; dark?: boolean }) {
    return (
        <div className={cn('rounded-2xl p-4', dark ? 'bg-forest text-white' : 'border border-line bg-surface')}>
            <p className={cn('text-[13px]', dark ? 'text-forest-muted' : 'text-muted')}>{label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{formatBRL(value)}</p>
        </div>
    );
}

function Line({ label, hint, value }: { label: string; hint?: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-divider py-2.5 last:border-b-0">
            <dt>
                {label}
                {hint && <span className="block text-xs text-muted">{hint}</span>}
            </dt>
            <dd className="font-medium tabular-nums">{formatBRL(value)}</dd>
        </div>
    );
}

function CategoryList({
    title,
    rows,
    total,
    empty,
}: {
    title: string;
    rows: { category: ReportCategory | null; amount: string }[];
    total: number;
    empty: string;
}) {
    return (
        <section className={cardClass}>
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            {rows.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{empty}</p>
            ) : (
                <ul className="mt-2">
                    {rows.map((r) => {
                        const value = Number(r.amount);
                        const share = total > 0 ? Math.round((value / total) * 100) : 0;
                        return (
                            <li key={r.category?.id ?? 'sem'} className="flex flex-col gap-1.5 border-b border-divider py-2.5 last:border-b-0">
                                <div className="flex items-center gap-2.5">
                                    <CategoryDot color={r.category?.color} />
                                    <span className="min-w-0 flex-1 truncate text-[15px]">{r.category?.name ?? 'Sem categoria'}</span>
                                    <span className="text-xs text-muted tabular-nums">{share}%</span>
                                    <span className="w-28 text-right font-medium tabular-nums">{formatBRL(value)}</span>
                                </div>
                                <div className="h-1.5 rounded bg-segment" aria-hidden>
                                    <div
                                        className="h-full rounded"
                                        style={{ width: `${Math.max(share, 1)}%`, background: r.category?.color ?? 'var(--color-muted)' }}
                                    />
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}