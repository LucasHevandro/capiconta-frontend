'use client';

import { formatBRL } from '@/lib/format';

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function shortLabel(month: string) {
    const [y, m] = month.split('-');
    return `${MONTH_SHORT[Number(m) - 1]}/${y.slice(2)}`;
}

function compact(value: number) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '−' : '';
    if (abs >= 1000) return `${sign}${(abs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    return `${sign}${Math.round(abs)}`;
}

/** Saldo previsto: ponto de partida (hoje) + saldo no fim de cada mês. */
export function BalanceChart({
    startingBalance,
    points,
}: {
    startingBalance: number;
    points: { month: string; balance: number }[];
}) {
    const W = 640;
    const H = 220;
    const pad = { top: 18, right: 16, bottom: 30, left: 56 };
    const values = [startingBalance, ...points.map((p) => p.balance), 0];
    let max = Math.max(...values);
    let min = Math.min(...values);
    if (max === min) {
        max += 100;
        min -= 100;
    }
    const span = max - min;
    max += span * 0.08;
    min -= span * 0.08;

    const n = points.length;
    const x = (i: number) => pad.left + (i / n) * (W - pad.left - pad.right);
    const y = (v: number) => pad.top + ((max - v) / (max - min)) * (H - pad.top - pad.bottom);

    const all = [{ label: 'hoje', balance: startingBalance }, ...points.map((p) => ({ label: shortLabel(p.month), balance: p.balance }))];
    const path = all.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.balance).toFixed(1)}`).join(' ');
    const area = `${path} L${x(n).toFixed(1)},${y(Math.max(min, 0)).toFixed(1)} L${x(0).toFixed(1)},${y(Math.max(min, 0)).toFixed(1)} Z`;
    const ticks = [max - span * 0.08, (max + min) / 2, min + span * 0.08];
    const labelEvery = n > 8 ? 2 : 1;
    const lowestIndex = all.reduce((low, p, i) => (p.balance < all[low].balance ? i : low), 0);

    return (
        <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Saldo previsto: hoje ${formatBRL(startingBalance)}, ${all
                .slice(1)
                .map((p) => `${p.label} ${formatBRL(p.balance)}`)
                .join(', ')}`}
        >
            {ticks.map((t) => (
                <g key={t}>
                    <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="stroke-divider" />
                    <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" fontSize="12" className="fill-muted">
                        {compact(t)}
                    </text>
                </g>
            ))}
            {min < 0 && (
                <>
                    <rect x={pad.left} y={y(0)} width={W - pad.left - pad.right} height={H - pad.bottom - y(0)} className="fill-danger-bg" />
                    <line x1={pad.left} x2={W - pad.right} y1={y(0)} y2={y(0)} className="stroke-expense" strokeDasharray="4 4" />
                    <text x={W - pad.right} y={y(0) - 6} textAnchor="end" fontSize="12" className="fill-expense">
                        zero
                    </text>
                </>
            )}
            <path d={area} className="fill-lime" opacity="0.35" />
            <path d={path} fill="none" className="stroke-brand" strokeWidth="2.5" strokeLinejoin="round" />
            {all.map((p, i) => (
                <g key={p.label + i}>
                    <circle cx={x(i)} cy={y(p.balance)} r={i === lowestIndex ? 5 : 3.5} className={p.balance < 0 ? 'fill-expense' : 'fill-brand'} />
                    {(i % labelEvery === 0 || i === n) && (
                        <text x={x(i)} y={H - 8} textAnchor={i === n ? 'end' : i === 0 ? 'start' : 'middle'} fontSize="12" className="fill-muted">
                            {p.label}
                        </text>
                    )}
                </g>
            ))}
        </svg>
    );
}