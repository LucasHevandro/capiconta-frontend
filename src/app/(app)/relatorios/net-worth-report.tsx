'use client';

import { useState } from 'react';
import { useNetWorthReport } from '@/hooks/reports/use-reports';
import { formatBRL } from '@/lib/format';
import type { NetWorthPoint } from '@/core/domain/report/report.types';
import { Chips, LoadState, cardClass, compact, monthAbbr, monthName } from './shared';

const PERIODS = [
    { value: 6, label: '6 meses' },
    { value: 12, label: '12 meses' },
    { value: 24, label: '24 meses' },
];

/** Quanto você tem no fim de cada mês: contas, investimentos e o que deve nos cartões. */
export function NetWorthReportView() {
    const [months, setMonths] = useState(12);
    const report = useNetWorthReport(months);

    return (
        <div className="flex flex-col gap-4 sm:gap-5">
            <Chips label="Período" options={PERIODS} value={months} onChange={setMonths} />
            <LoadState isLoading={report.isLoading} error={report.error}>
                {report.data && <NetWorth points={report.data.points} />}
            </LoadState>
        </div>
    );
}

function NetWorth({ points }: { points: NetWorthPoint[] }) {
    const totals = points.map((p) => Number(p.total));
    const now = points[points.length - 1];
    const first = totals[0];
    const current = totals[totals.length - 1];
    const prev = totals[totals.length - 2] ?? current;
    const change = current - first;

    return (
        <>
            <section className="rounded-2xl bg-forest p-4 text-white sm:p-5">
                <p className="text-[13px] text-forest-muted">Patrimônio no fim de {monthName(now.month)}</p>
                <p className="mt-1 font-display text-[34px] leading-tight font-semibold tabular-nums">{formatBRL(current)}</p>
                <p className="text-[13px] text-forest-text tabular-nums">
                    {change >= 0 ? '+' : '−'} {formatBRL(Math.abs(change))} desde {monthName(points[0].month)} ·{' '}
                    {current - prev >= 0 ? '+' : '−'} {formatBRL(Math.abs(current - prev))} no último mês
                </p>
            </section>

            <section className={cardClass}>
                <h2 className="font-display text-lg font-semibold">Evolução</h2>
                <Line points={points} />
            </section>

            <section className={cardClass}>
                <h2 className="font-display text-lg font-semibold">Do que é feito hoje</h2>
                <dl className="mt-2">
                    <Row label="Contas, carteira e poupança" value={Number(now.cash)} />
                    <Row label="Investimentos" hint="pelo valor de mercado" value={Number(now.investments)} />
                    <Row label="Faturas em aberto dos cartões" value={Number(now.cards)} />
                    <div className="flex items-center justify-between gap-3 pt-3 font-semibold">
                        <dt>Total</dt>
                        <dd className="tabular-nums">{formatBRL(current)}</dd>
                    </div>
                </dl>
                <p className="mt-3 text-[13px] text-muted">
                    Dívidas parceladas (empréstimos, financiamentos) ainda não entram nesta conta; veja quanto falta em Dívidas.
                </p>
            </section>
        </>
    );
}

function Row({ label, hint, value }: { label: string; hint?: string; value: number }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-divider py-2.5">
            <dt>
                {label}
                {hint && <span className="block text-xs text-muted">{hint}</span>}
            </dt>
            <dd className={value < 0 ? 'font-medium text-expense tabular-nums' : 'font-medium tabular-nums'}>{formatBRL(value)}</dd>
        </div>
    );
}

/**
 * Linha do patrimônio total no fim de cada mês. O desenho estica na largura; os rótulos são
 * HTML para continuarem legíveis no celular.
 */
function Line({ points }: { points: NetWorthPoint[] }) {
    const values = points.map((p) => Number(p.total));
    let max = Math.max(...values, 0);
    const min = Math.min(...values, 0);
    if (max === min) max += 100;
    max += (max - min) * 0.08;

    const n = points.length - 1 || 1;
    const x = (i: number) => (i / n) * 100;
    const y = (v: number) => ((max - v) / (max - min)) * 100;
    const path = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
    const area = `${path} L100,${y(0).toFixed(2)} L0,${y(0).toFixed(2)} Z`;
    const every = points.length > 12 ? 3 : points.length > 6 ? 2 : 1;

    return (
        <div className="mt-3">
            <div className="relative h-44 border-b border-line">
                <span className="absolute top-0 left-0 text-[11px] text-muted tabular-nums">{compact(max)}</span>
                {min < 0 && (
                    <span className="absolute left-0 text-[11px] text-expense" style={{ top: `calc(${y(0)}% - 16px)` }}>
                        zero
                    </span>
                )}
                <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full overflow-visible"
                    role="img"
                    aria-label={`Patrimônio: ${points.map((p) => `${monthName(p.month)} ${formatBRL(p.total)}`).join(', ')}`}
                >
                    <line x1="0" x2="100" y1="50" y2="50" className="stroke-divider" vectorEffect="non-scaling-stroke" />
                    <path d={area} className="fill-lime" opacity="0.35" />
                    <path
                        d={path}
                        fill="none"
                        className="stroke-brand"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            </div>
            <div className="relative mt-1 h-4" aria-hidden>
                {points.map((p, i) =>
                    i % every === 0 || i === points.length - 1 ? (
                        <span
                            key={p.month}
                            className="absolute text-[11px] text-muted"
                            style={{
                                left: `${x(i)}%`,
                                transform: i === 0 ? 'none' : i === points.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
                            }}
                        >
                            {monthAbbr(p.month)}
                        </span>
                    ) : null,
                )}
            </div>
        </div>
    );
}