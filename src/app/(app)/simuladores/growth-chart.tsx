'use client';

import { useEffect, useRef, useState } from 'react';
import { formatBRL, shiftMonth } from '@/lib/format';

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "2027-12" → "dez/27" */
export const shortMonth = (month: string) => `${MONTH_SHORT[Number(month.slice(5, 7)) - 1]}/${month.slice(2, 4)}`;

/** R$ 52.193 → "52 mil"; acima de 1 milhão, "1,2 mi" */
function compact(value: number) {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')} mi`;
    if (value >= 1000) return `${Math.round(value / 1000)} mil`;
    return String(Math.round(value));
}

interface Props {
    /** Primeiro mês da curva (mês 0), AAAA-MM */
    start: string;
    /** Valor de cada mês (linha cheia) */
    values: number[];
    /** Referência tracejada: o que foi guardado, mês a mês */
    reference?: number[];
    /** Linha horizontal tracejada (a meta) */
    target?: number;
    /** Mês (índice) do prazo: linha vertical */
    deadline?: number;
    /** Mês (índice) marcado com um ponto (quando chega na meta) */
    marker?: number | null;
    label: string;
    valueName: string;
    referenceName?: string;
}

/**
 * Curva dos simuladores: o valor mês a mês (linha cheia) contra uma referência tracejada
 * (o que foi guardado, ou a meta). Passar o dedo ou o mouse mostra o mês.
 */
export function GrowthChart({ start, values, reference, target, deadline, marker, label, valueName, referenceName }: Props) {
    const [hover, setHover] = useState<number | null>(null);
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
    const H = width < 480 ? 200 : 240;
    const pad = { top: 16, right: 64, bottom: 28, left: 48 };
    const n = values.length;
    const max = Math.max(1, ...values, ...(reference ?? []), (target ?? 0) * 1.1) * 1.05;
    const plotW = W - pad.left - pad.right;
    const x = (i: number) => pad.left + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
    const y = (v: number) => pad.top + ((max - v) / max) * (H - pad.top - pad.bottom);
    const path = (list: number[]) => list.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

    // Um rótulo por ano (ou por semestre, se curto), sem passar de ~1 a cada 70 px
    const every = n - 1 <= 24 ? 6 : 12;
    const candidates = Array.from({ length: n }, (_, i) => i).filter((i) => i > 0 && i % every === 0);
    const step = Math.max(1, Math.ceil(candidates.length / Math.max(2, Math.floor(plotW / 70))));
    const ticks = candidates.filter((_, k) => (k + 1) % step === 0 || candidates.length <= 2);

    const grid = [0, max / 2, max / 1.05];
    const last = n - 1;
    let endValue = y(values[last]);
    let endRef = reference ? y(reference[last]) : target !== undefined ? y(target) : 0;
    if (Math.abs(endValue - endRef) < 14) {
        if (endValue <= endRef) endRef = endValue + 14;
        else endValue = endRef + 14;
    }

    const active = hover;
    const tooltipLeft = active === null ? 0 : Math.min(Math.max((x(active) / W) * 100, 14), 80);

    return (
        <div ref={boxRef} className="relative" onMouseLeave={() => setHover(null)}>
            <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-auto w-full touch-pan-y"
                role="img"
                aria-label={label}
                onPointerMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const px = ((e.clientX - rect.left) / rect.width) * W;
                    const i = Math.round(((px - pad.left) / plotW) * (n - 1));
                    setHover(Math.min(n - 1, Math.max(0, i)));
                }}
            >
                {grid.map((g) => (
                    <g key={g}>
                        <line x1={pad.left} x2={W - pad.right} y1={y(g)} y2={y(g)} className="stroke-divider" />
                        <text x={pad.left - 8} y={y(g) + 4} textAnchor="end" fontSize="12" className="fill-muted">
                            {compact(g)}
                        </text>
                    </g>
                ))}

                {deadline !== undefined && deadline <= last && (
                    <line x1={x(deadline)} x2={x(deadline)} y1={pad.top} y2={H - pad.bottom} className="stroke-axis" />
                )}
                {target !== undefined && (
                    <line
                        x1={pad.left}
                        x2={W - pad.right}
                        y1={y(target)}
                        y2={y(target)}
                        className="stroke-muted"
                        strokeWidth="1.5"
                        strokeDasharray="5 5"
                    />
                )}
                {reference && (
                    <path d={path(reference)} fill="none" className="stroke-muted" strokeWidth="2" strokeDasharray="5 5" strokeLinejoin="round" />
                )}
                {active !== null && (
                    <line x1={x(active)} x2={x(active)} y1={pad.top} y2={H - pad.bottom} className="stroke-axis" />
                )}
                <path d={path(values)} fill="none" className="stroke-series-1" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

                {marker !== null && marker !== undefined && marker <= last && (
                    <circle cx={x(marker)} cy={y(values[marker])} r="4.5" className="fill-series-1 stroke-surface" strokeWidth="2" />
                )}
                {active !== null && (
                    <circle cx={x(active)} cy={y(values[active])} r="4.5" className="fill-series-1 stroke-surface" strokeWidth="2" />
                )}

                <text x={W - pad.right + 8} y={endValue + 4} fontSize="12" fontWeight="600" className="fill-ink">
                    {compact(values[last])}
                </text>
                {(reference || target !== undefined) && (
                    <text x={W - pad.right + 8} y={endRef + 4} fontSize="12" className="fill-muted">
                        {reference ? compact(reference[last]) : 'meta'}
                    </text>
                )}

                {ticks.map((i) => (
                    <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" className="fill-muted">
                        {shortMonth(shiftMonth(start, i))}
                    </text>
                ))}
            </svg>

            {active !== null && (
                <div
                    className="pointer-events-none absolute top-0 min-w-[168px] -translate-x-1/2 rounded-xl border border-line bg-surface px-3 py-2 text-[13px] shadow-md"
                    style={{ left: `${tooltipLeft}%` }}
                >
                    <p className="font-semibold">{shortMonth(shiftMonth(start, active))}</p>
                    <p className="flex justify-between gap-3 tabular-nums">
                        <span>{valueName}</span>
                        <span className="font-semibold">{formatBRL(values[active])}</span>
                    </p>
                    {reference && referenceName && (
                        <p className="flex justify-between gap-3 text-muted tabular-nums">
                            <span>{referenceName}</span>
                            <span>{formatBRL(reference[active])}</span>
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}