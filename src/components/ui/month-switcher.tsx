'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthLabel, shiftMonth } from '@/lib/format';

export function MonthSwitcher({
    month,
    onChange,
}: {
    month: string;
    onChange: (month: string) => void;
}) {
    return (
        <div className="flex items-center rounded-xl border border-line-strong bg-surface">
            <button
                type="button"
                onClick={() => onChange(shiftMonth(month, -1))}
                aria-label="Mês anterior"
                className="grid size-11 place-items-center rounded-l-xl hover:bg-ground"
            >
                <ChevronLeft className="size-5" aria-hidden />
            </button>
            <span className="min-w-[9.5rem] text-center font-medium" aria-live="polite">
                {monthLabel(month)}
            </span>
            <button
                type="button"
                onClick={() => onChange(shiftMonth(month, 1))}
                aria-label="Próximo mês"
                className="grid size-11 place-items-center rounded-r-xl hover:bg-ground"
            >
                <ChevronRight className="size-5" aria-hidden />
            </button>
        </div>
    );
}