'use client';

import { useEffect, useRef, useState } from 'react';
import { formatPercent } from '@/lib/investments';
import type { PortfolioPerformance } from '@/core/domain/investment/investment.types';

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const dayLabel = (date: string) => `${Number(date.slice(8, 10))} ${MONTH_SHORT[Number(date.slice(5, 7)) - 1]}`;
const monthLabel = (date: string) => MONTH_SHORT[Number(date.slice(5, 7)) - 1];

/**
 * Rentabilidade acumulada da carteira (linha cheia) contra o CDI (tracejada, referência).
 * Passar o dedo ou o mouse mostra os dois valores do dia.
 */
export function PerformanceChart({ points }: { points: PortfolioPerformance['points'] }) {
    const [hover, setHover] = useState<number | null>(null);
    // O desenho usa a largura real do card: no celular o texto fica do mesmo tamanho que no computador
    const boxRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(640);
    useEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    const W = width;
    const H = width < 480 ? 200 : 220;
    const pad = { top: 16, right: 64, bottom: 28, left: 44 };
    const values = points.flatMap((p) => [p.portfolio, p.cdi, 0]);
    let max = Math.max(...values);
    let min = Math.min(...values);
    if (max - min < 1) {
        max += 0.5;
        min -= 0.5;
    }
    const span = max - min;
    max += span * 0.1;
    min -= span * 0.05;

    const n = points.length;
    const plotW = W - pad.left - pad.right;
    const x = (i: number) => pad.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const y = (v: number) => pad.top + ((max - v) / (max - min)) * (H - pad.top - pad.bottom);
    const line = (key: 'portfolio' | 'cdi') =>
        points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ');

    // Rótulos de eixo: no começo de cada mês (se for longo) ou alguns dias
    const long = n > 0 && points[n - 1].date.slice(0, 7) !== points[0].date.slice(0, 7);
    const ticks = points
        .map((p, i) => ({ i, label: long ? monthLabel(p.date) : dayLabel(p.date), month: p.date.slice(0, 7) }))
        .filter((t, idx, all) => (long ? idx === 0 || t.month !== all[idx - 1].month : idx % Math.max(1, Math.ceil(n / 6)) === 0));
    const step = Math.max(1, Math.ceil(ticks.length / Math.max(3, Math.floor(plotW / 70))));
    const shownTicks = ticks.filter((_, k) => k % step === 0);

    const grid = [max - span * 0.1, (max + min) / 2, min + span * 0.05];
    const last = points[n - 1];
    let endPortfolio = y(last.portfolio);
    let endCdi = y(last.cdi);
    if (Math.abs(endPortfolio - endCdi) < 14) {
        if (endPortfolio <= endCdi) endCdi = endPortfolio + 14;
        else endPortfolio = endCdi + 14;
    }

    const active = hover === null ? null : points[hover];
    const tooltipLeft = hover === null ? 0 : Math.min(Math.max((x(hover) / W) * 100, 12), 82);

    return (
        <div ref={boxRef} className="relative" onMouseLeave={() => setHover(null)}>
            <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-auto w-full touch-pan-y"
                role="img"
                aria-label={`Rentabilidade acumulada: carteira ${formatPercent(last.portfolio)}, CDI ${formatPercent(last.cdi)}`}
                onPointerMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const px = ((e.clientX - rect.left) / rect.width) * W;
                    const i = n === 1 ? 0 : Math.round(((px - pad.left) / plotW) * (n - 1));
                    setHover(Math.min(n - 1, Math.max(0, i)));
                }}
            >
                {grid.map((g) => (
                    <g key={g}>
                        <line x1={pad.left} x2={W - pad.right} y1={y(g)} y2={y(g)} className="stroke-divider" />
                        <text x={pad.left - 8} y={y(g) + 4} textAnchor="end" fontSize="12" className="fill-muted">
                            {formatPercent(g, { signed: false, digits: 1 })}
                        </text>
                    </g>
                ))}
                {min < 0 && <line x1={pad.left} x2={W - pad.right} y1={y(0)} y2={y(0)} className="stroke-axis" />}

                {active && (
                    <line x1={x(hover!)} x2={x(hover!)} y1={pad.top} y2={H - pad.bottom} className="stroke-axis" />
                )}

                <path d={line('cdi')} fill="none" className="stroke-muted" strokeWidth="2" strokeDasharray="5 5" strokeLinejoin="round" />
                <path d={line('portfolio')} fill="none" className="stroke-series-1" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

                {active && (
                    <>
                        <circle cx={x(hover!)} cy={y(active.cdi)} r="4" className="fill-muted stroke-surface" strokeWidth="2" />
                        <circle cx={x(hover!)} cy={y(active.portfolio)} r="4.5" className="fill-series-1 stroke-surface" strokeWidth="2" />
                    </>
                )}

                <text x={W - pad.right + 8} y={endPortfolio + 4} fontSize="12" fontWeight="600" className="fill-ink">
                    {formatPercent(last.portfolio, { digits: 1 })}
                </text>
                <text x={W - pad.right + 8} y={endCdi + 4} fontSize="12" className="fill-muted">
                    {formatPercent(last.cdi, { digits: 1 })}
                </text>

                {shownTicks.map((t) => (
                    <text key={t.i} x={x(t.i)} y={H - 8} textAnchor="middle" fontSize="12" className="fill-muted">
                        {t.label}
                    </text>
                ))}
            </svg>

            {active && (
                <div
                    className="pointer-events-none absolute top-0 min-w-[148px] -translate-x-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-[13px] shadow-md"
                    style={{ left: `${tooltipLeft}%` }}
                >
                    <p className="font-semibold">{dayLabel(active.date)}</p>
                    <p className="flex justify-between gap-3 tabular-nums">
                        <span>Carteira</span>
                        <span className="font-semibold">{formatPercent(active.portfolio)}</span>
                    </p>
                    <p className="flex justify-between gap-3 text-muted tabular-nums">
                        <span>CDI</span>
                        <span>{formatPercent(active.cdi)}</span>
                    </p>
                </div>
            )}
        </div>
    );
}