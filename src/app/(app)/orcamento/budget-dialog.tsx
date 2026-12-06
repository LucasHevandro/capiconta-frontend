'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useCategories } from '@/hooks/categories/use-categories';
import {
    useBudgetSuggestions,
    useRemoveBudgetOverride,
    useSetBudget,
} from '@/hooks/budgets/use-budgets';
import { formatAmountInput, formatBRL, monthLabel, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { BudgetCategory, BudgetItem, BudgetScope } from '@/core/domain/budget/budget.types';

interface Props {
    month: string;
    /** null = escolher a categoria no formulário */
    category: BudgetCategory | null;
    /** Limite que já vale neste mês (edição) */
    item: BudgetItem | null;
    /** Categorias que já aparecem na tela (não oferecer de novo no "Novo limite") */
    excludeIds: Set<string>;
    onClose: () => void;
}

export function BudgetDialog({ month, category, item, excludeIds, onClose }: Props) {
    const [categoryId, setCategoryId] = useState(category?.id ?? '');
    const [amount, setAmount] = useState(item ? formatAmountInput(item.amount) : '');
    const [scope, setScope] = useState<BudgetScope>(item?.source === 'MONTH' ? 'month' : 'default');
    const [formError, setFormError] = useState<string | null>(null);

    const categories = useCategories('EXPENSE');
    const suggestions = useBudgetSuggestions(month);
    const save = useSetBudget();
    const resetMonth = useRemoveBudgetOverride();
    const busy = save.isPending || resetMonth.isPending;
    const mutationError = save.error ?? resetMonth.error;

    const options = categories.data?.filter((c) => !excludeIds.has(c.id)) ?? [];
    const suggestion = suggestions.data?.items.find((s) => s.categoryId === categoryId);
    const label = monthLabel(month).toLowerCase();

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const value = parseBRL(amount);
        if (!categoryId) return setFormError('Escolha a categoria.');
        if (value === null || value < 0) return setFormError('Informe um valor.');
        setFormError(null);
        save.mutate({ categoryId, input: { amount: value, month, scope } }, { onSuccess: onClose });
    }

    return (
        <Dialog open title={category ? `Limite de ${category.name}` : 'Novo limite'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    {!category && (
                        <label className={labelClass}>
                            Categoria
                            <select
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                className={cn(inputClass, 'px-2')}
                            >
                                <option value="">Escolha…</option>
                                {options.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}

                    <label className={labelClass}>
                        Limite por mês
                        <input
                            data-autofocus
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(amount);
                                if (value !== null) setAmount(formatAmountInput(value));
                            }}
                            placeholder="0,00"
                            className={cn(inputClass, 'h-14 font-display text-[26px]')}
                        />
                    </label>

                    {suggestion && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand-strong">
                            <span>
                                Média{' '}
                                {suggestions.data && suggestions.data.basisMonths > 1
                                    ? `dos últimos ${suggestions.data.basisMonths} meses`
                                    : 'do último mês'}
                                : <b className="font-semibold">{formatBRL(suggestion.average)}</b>
                            </span>
                            <button
                                type="button"
                                onClick={() => setAmount(formatAmountInput(suggestion.average))}
                                className="h-9 rounded-lg px-2.5 font-medium hover:bg-surface/70"
                            >
                                Usar
                            </button>
                        </div>
                    )}

                    <fieldset className="flex flex-col gap-2">
                        <legend className="mb-1.5 text-sm font-medium">Vale para</legend>
                        {(
                            [
                                { value: 'default', text: `Todo mês, a partir de ${label}` },
                                { value: 'month', text: `Só em ${label}` },
                            ] as const
                        ).map((o) => (
                            <label
                                key={o.value}
                                className={cn(
                                    'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-[15px]',
                                    scope === o.value ? 'border-2 border-brand-strong bg-brand-soft' : 'border border-field',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="scope"
                                    value={o.value}
                                    checked={scope === o.value}
                                    onChange={() => setScope(o.value)}
                                    className="size-4 accent-brand"
                                />
                                {o.text}
                            </label>
                        ))}
                        <span className="text-[13px] text-muted">
                            {scope === 'default'
                                ? 'Os meses anteriores continuam com o limite que tinham.'
                                : item?.defaultAmount
                                    ? `Nos outros meses continua valendo ${formatBRL(item.defaultAmount)}.`
                                    : 'Nos outros meses a categoria fica sem limite.'}
                        </span>
                    </fieldset>

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {save.isPending ? 'Salvando…' : 'Salvar limite'}
                    </button>

                    {item?.source === 'MONTH' && item.defaultAmount !== null && (
                        <button
                            type="button"
                            onClick={() =>
                                resetMonth.mutate({ categoryId: item.category.id, month }, { onSuccess: onClose })
                            }
                            className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                        >
                            Voltar ao padrão ({formatBRL(item.defaultAmount)})
                        </button>
                    )}

                    {item && (
                        <button
                            type="button"
                            onClick={() =>
                                save.mutate(
                                    { categoryId: item.category.id, input: { amount: null, month, scope: 'default' } },
                                    { onSuccess: onClose },
                                )
                            }
                            className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                        >
                            Remover limite a partir de {label}
                        </button>
                    )}
                </fieldset>
            </form>
        </Dialog>
    );
}