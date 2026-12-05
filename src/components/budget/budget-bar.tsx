import { cn } from '@/lib/utils';
import type { BudgetStatus } from '@/core/domain/budget/budget.types';

export const BUDGET_STATUS_LABEL: Record<BudgetStatus, string> = {
    OK: 'Dentro',
    WARNING: 'Atenção',
    OVER: 'Estourou',
};

const BAR_COLOR: Record<BudgetStatus, string> = {
    OK: 'bg-brand',
    WARNING: 'bg-[#c98a00]',
    OVER: 'bg-expense',
};

export const BUDGET_TEXT_COLOR: Record<BudgetStatus, string> = {
    OK: 'text-brand',
    WARNING: 'text-[#8a5d00]',
    OVER: 'text-expense',
};

/**
 * Barra do orçamento: parte cheia = gasto; parte clara = comprometido (previstos
 * e contas fixas pendentes). Acima de 100% a barra fica cheia na cor de estouro.
 */
export function BudgetBar({
    amount,
    spent,
    committed,
    status,
    className,
}: {
    amount: number;
    spent: number;
    committed: number;
    status: BudgetStatus;
    className?: string;
}) {
    const base = Math.max(amount, spent + committed, 1);
    const spentPct = Math.min(100, (spent / base) * 100);
    const committedPct = Math.min(100 - spentPct, (committed / base) * 100);
    const limitPct = amount > 0 ? Math.min(100, (amount / base) * 100) : 0;

    return (
        <span className={cn('relative block h-2.5 overflow-hidden rounded-full bg-[#eeede7]', className)} aria-hidden>
            <span className={cn('absolute inset-y-0 left-0', BAR_COLOR[status])} style={{ width: `${spentPct}%` }} />
            <span
                className={cn('absolute inset-y-0 opacity-35', BAR_COLOR[status])}
                style={{ left: `${spentPct}%`, width: `${committedPct}%` }}
            />
            {/* Marca do limite quando o gasto passou dele */}
            {limitPct < 100 && (
                <span className="absolute inset-y-0 w-0.5 bg-ink/60" style={{ left: `calc(${limitPct}% - 1px)` }} />
            )}
        </span>
    );
}