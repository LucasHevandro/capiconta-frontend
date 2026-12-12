'use client';

import { useId } from 'react';
import { formatAmountInput, parseBRL } from '@/lib/format';
import { cn } from '@/lib/utils';
import { inputClass, labelClass } from '@/lib/form-styles';

/** Campo de valor em reais: aceita "1.500,00" ou "1500", formata ao sair do campo. */
export function MoneyField({ label, value, onChange }: { label: string; value: string; onChange: (text: string) => void }) {
    return (
        <label className={labelClass}>
            {label}
            <input
                inputMode="decimal"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onBlur={() => {
                    const parsed = parseBRL(value);
                    if (parsed !== null) onChange(formatAmountInput(parsed));
                }}
                placeholder="0,00"
                className={cn(inputClass, 'tabular-nums')}
            />
        </label>
    );
}

/** Escolha única em botões (prazo, taxa): um grupo de rádios com cara de chips. */
export function ChoiceChips<T extends string | number>({
    label,
    options,
    value,
    onChange,
    columns,
}: {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    /** Grade com colunas iguais; sem, as opções quebram linha */
    columns?: number;
}) {
    const id = useId();
    return (
        <div className="flex flex-col gap-1.5">
            <span id={id} className="text-sm font-medium">
                {label}
            </span>
            <div
                role="radiogroup"
                aria-labelledby={id}
                className={columns ? 'grid gap-1.5' : 'flex flex-wrap gap-1.5'}
                style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
            >
                {options.map((o) => (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={value === o.value}
                        onClick={() => onChange(o.value)}
                        className={cn(
                            'min-h-11 rounded-xl border px-2 text-sm font-semibold',
                            value === o.value
                                ? 'border-forest bg-forest text-white dark:border-brand dark:bg-brand dark:text-forest'
                                : 'border-field bg-surface hover:border-brand-strong',
                        )}
                    >
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** "14.9" → "14,90%" */
export const percentText = (value: number, digits = 2) => `${value.toFixed(digits).replace('.', ',')}%`;