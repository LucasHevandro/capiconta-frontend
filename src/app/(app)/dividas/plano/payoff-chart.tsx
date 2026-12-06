'use client';

import { formatBRL, monthLabel } from '@/lib/format';

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function shortLabel(month: string) {
    const [y, m] = month.split('-');
    return `${MONTH_SHORT[Number(m) - 1]}/${y.slice(2)}`;
}

function compact(value: number) {
    const abs = Math.abs(value);
    if (abs >= 1000) return `${(abs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    return `${Math.round(abs)}`;
}

/** Dívida total ao longo do tempo, com um ponto no mês em que cada dívida termina. */
export function PayoffChart({
    startBalance,
    timeline,
    markers,
}: {
    startBalance: number;
    timeline: { month: string; balance: number }[];
    markers: { month: string; name: string }[];
}) {
    const n = timeline.length;
    if (n === 0) return null;

    const W = 640;
    const H = 220;
    const pad = { top: 18, right: 16, bottom: 30, left: 56 };
    const all = [
        { label: 'hoje', month: null as string | null, balance: startBalance },
        ...timeline.map((t) => ({ label: shortLabel(t.month), month: t.month, balance: t.balance })),
    ];
    const top = Math.max(1, ...all.map((p) => p.balance));
    const max = top * 1.08;

    const x = (i: number) => pad.left + (i / n) * (W - pad.left - pad.right);
    const y = (v: number) => pad.top + ((max - v) / max) * (H - pad.top - pad.bottom);

    const path = all.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.balance).toFixed(1)}`).join(' ');
    const area = `${path} L${x(n).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;
    const ticks = [top, top / 2, 0];
    const labelEvery = Math.max(1, Math.ceil((n + 1) / 7));
    const slot = (W - pad.left - pad.right) / n;

    // Agrupa dívidas que terminam no mesmo mês
    const indexByMonth = new Map(timeline.map((t, i) => [t.month, i + 1]));
    const grouped = new Map<number, string[]>();
    for (const m of markers) {
        const i = indexByMonth.get(m.month);
        if (i !== undefined) grouped.set(i, [...(grouped.get(i) ?? []), m.name]);
    }

    const last = timeline[n - 1];

    return (
        <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Dívida total: hoje ${formatBRL(startBalance)}, chega a ${formatBRL(last.balance)} em ${monthLabel(last.month)}`}
        >
            {ticks.map((t) => (
                <g key={t}>
                    <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className={t === 0 ? 'stroke-axis' : 'stroke-divider'} />
                    <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" fontSize="12" className="fill-muted">
                        {compact(t)}
                    </text>
                </g>
            ))}

            <path d={area} className="fill-lime" opacity="0.35" />
            <path d={path} fill="none" className="stroke-brand" strokeWidth="2" strokeLinejoin="round" />

            {all.map((p, i) =>
                i % labelEvery === 0 ? (
                    <text key={`l${i}`} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" className="fill-muted">
                        {p.label}
                    </text>
                ) : null,
            )}

            {[...grouped.keys()].map((i) => (
                <circle key={`m${i}`} cx={x(i)} cy={y(all[i].balance)} r={5.5} className="fill-lime stroke-forest" strokeWidth="2" />
            ))}

            {/* Áreas de hover: mais largas que o ponto, com o valor do mês */}
            {all.map((p, i) => {
                const done = grouped.get(i);
                return (
                    <rect
                        key={`h${i}`}
                        x={x(i) - slot / 2}
                        y={pad.top}
                        width={slot}
                        height={H - pad.top - pad.bottom}
                        fill="transparent"
                    >
                        <title>
                            {`${p.month ? monthLabel(p.month) : 'Hoje'}: ${formatBRL(p.balance)}${done ? `\nQuitada: ${done.join(', ')}` : ''}`}
                        </title>
                    </rect>
                );
            })}
        </svg>
    );
}