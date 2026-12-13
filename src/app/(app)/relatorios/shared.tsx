import type { ReactNode } from 'react';
import { formatBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';

export const cardClass = 'rounded-2xl border border-line bg-surface p-4 sm:p-5';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** 2026-12 → dez */
export const monthAbbr = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];
/** 2026-12 → dezembro */
export const monthName = (month: string) => MONTHS_LONG[Number(month.slice(5, 7)) - 1];

/** 12500 → 12,5 mil; para eixos e rótulos curtos */
export function compact(value: number) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '−' : '';
    if (abs >= 1000) return `${sign}${(abs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    return `${sign}${Math.round(abs)}`;
}

/** "+ R$ 450,00" / "− R$ 150,00" com a cor de quem gastou mais (expense) ou menos (brand). */
export function Delta({ value, moreIsBad = true }: { value: number; moreIsBad?: boolean }) {
    if (Math.abs(value) < 0.005) return <span className="text-muted">igual</span>;
    const bad = moreIsBad ? value > 0 : value < 0;
    return (
        <span className={cn('font-medium tabular-nums', bad ? 'text-expense' : 'text-brand')}>
            {value > 0 ? '+' : '−'} {formatBRL(Math.abs(value))}
        </span>
    );
}

export function CategoryDot({ color }: { color: string | null | undefined }) {
    return <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color ?? 'var(--color-muted)' }} />;
}

export function LoadState({ isLoading, error, children }: { isLoading: boolean; error: unknown; children: ReactNode }) {
    if (isLoading) return <p className="py-6 text-muted">Carregando…</p>;
    if (error) {
        return (
            <p role="alert" className={errorAlertClass}>
                {getErrorMessage(error, 'Não foi possível carregar o relatório')}
            </p>
        );
    }
    return <>{children}</>;
}

/** Botões de escolha (período, ano). */
export function Chips<T extends string | number>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
            {options.map((o) => (
                <button
                    key={String(o.value)}
                    type="button"
                    aria-pressed={o.value === value}
                    onClick={() => onChange(o.value)}
                    className={cn(
                        'h-11 rounded-full px-4 text-sm font-semibold',
                        o.value === value ? 'bg-forest text-lime' : 'border border-field bg-surface hover:border-brand-strong',
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}