'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { MonthSwitcher } from '@/components/ui/month-switcher';
import { BUDGET_STATUS_LABEL, BUDGET_TEXT_COLOR, BudgetBar } from '@/components/budget/budget-bar';
import { useBudget } from '@/hooks/budgets/use-budgets';
import { currentMonth, formatBRL, isValidMonth, monthName } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import type { BudgetCategory, BudgetItem } from '@/core/domain/budget/budget.types';
import { BudgetDialog } from './budget-dialog';

type Editing = { category: BudgetCategory | null; item: BudgetItem | null } | null;

export function BudgetView() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const monthParam = searchParams.get('mes');
    const month = isValidMonth(monthParam) ? monthParam : currentMonth();
    const [editing, setEditing] = useState<Editing>(null);

    const budget = useBudget(month);
    const b = budget.data;

    function changeMonth(next: string) {
        const params = new URLSearchParams(searchParams);
        params.set('mes', next);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }

    const remaining = b ? Number(b.totals.remaining) : 0;
    const usedIds = new Set([...(b?.items ?? []), ...(b?.unbudgeted ?? [])].map((i) => i.category.id));

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Orçamento</h1>
                    <p className="text-sm text-muted sm:text-[15px]">Quanto você quer gastar por categoria, e quanto já foi.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <MonthSwitcher month={month} onChange={changeMonth} />
                    <button
                        type="button"
                        onClick={() => setEditing({ category: null, item: null })}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
                    >
                        <Plus className="size-5" aria-hidden />
                        Novo limite
                    </button>
                </div>
            </header>

            {budget.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(budget.error, 'Não foi possível carregar o orçamento')}
                </p>
            )}
            {!b && budget.isLoading && <p className="text-muted">Carregando…</p>}

            {b && (
                <div className={cn('flex flex-col gap-5', budget.isFetching && 'opacity-70 transition-opacity')}>
                    {b.items.length > 0 && (
                        <section aria-label="Resumo" className="grid grid-cols-2 gap-2.5 max-sm:[&>:last-child:nth-child(even)]:col-span-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] sm:gap-3.5">
                            <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-muted sm:text-sm">Orçado em {monthName(month)}</div>
                                <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">{formatBRL(b.totals.budgeted)}</div>
                            </div>
                            <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-muted sm:text-sm">Gasto</div>
                                <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">{formatBRL(b.totals.spent)}</div>
                                {Number(b.totals.committed) > 0 && (
                                    <div className="text-xs sm:text-[13px] text-muted">+ {formatBRL(b.totals.committed)} comprometido</div>
                                )}
                            </div>
                            <div className="col-span-2 rounded-2xl bg-forest px-4 py-3.5 text-white max-sm:order-first sm:col-span-1 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-forest-muted sm:text-sm">{remaining >= 0 ? 'Ainda cabe' : 'Passou do orçado'}</div>
                                <div className={cn('mt-1 font-display text-[28px] leading-tight font-semibold sm:text-[32px]', remaining >= 0 ? 'text-lime' : 'text-forest-negative')}>
                                    {formatBRL(Math.abs(remaining))}
                                </div>
                                <div className="text-xs sm:text-[13px] text-forest-ink">já descontado o comprometido</div>
                            </div>
                            {b.totals.dailyAllowance !== null && (
                                <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                                    <div className="text-[13px] text-muted sm:text-sm">Por dia até o fim do mês</div>
                                    <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">
                                        {/* Estourado, "R$ 0,00 por dia" parecia um valor a seguir */}
                                        {Number(b.totals.dailyAllowance) > 0 ? formatBRL(b.totals.dailyAllowance) : 'Sem folga'}
                                    </div>
                                    <div className="text-xs sm:text-[13px] text-muted">
                                        {b.daysLeft} {b.daysLeft === 1 ? 'dia' : 'dias'}
                                        {b.isCurrent ? ', contando hoje' : ''}
                                    </div>
                                </div>
                            )}
                        </section>
                    )}

                    {b.items.length === 0 && (
                        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-10 text-center">
                            <h2 className="font-display text-xl font-semibold">Nenhum limite em {monthName(month)}</h2>
                            <p className="max-w-md text-sm text-muted">
                                Defina quanto quer gastar em cada categoria. O limite vale para todo mês, e dá para ajustar
                                um mês específico quando precisar.
                            </p>
                            <button
                                type="button"
                                onClick={() => setEditing({ category: null, item: null })}
                                className="mt-2 font-medium text-brand hover:text-brand-strong"
                            >
                                Definir o primeiro limite
                            </button>
                        </section>
                    )}

                    {b.items.length > 0 && (
                        <section className="rounded-2xl border border-line bg-surface px-5 py-2">
                            <ul>
                                {b.items.map((item) => (
                                    <BudgetRow
                                        key={item.category.id}
                                        item={item}
                                        month={month}
                                        onEdit={() => setEditing({ category: item.category, item })}
                                    />
                                ))}
                            </ul>
                        </section>
                    )}

                    {b.unbudgeted.length > 0 && (
                        <section className="rounded-2xl border border-line bg-surface p-5">
                            <h2 className="font-display text-xl font-semibold">Gastos sem limite</h2>
                            <p className="text-[13px] text-muted">
                                {formatBRL(b.totals.spentOutsideBudget)} em categorias sem orçamento neste mês.
                            </p>
                            <ul className="mt-2">
                                {b.unbudgeted.map((u) => (
                                    <li
                                        key={u.category.id}
                                        className="flex flex-wrap items-center gap-3 border-t border-divider py-2.5 first:border-t-0"
                                    >
                                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: u.category.color ?? '#9aa39f' }} aria-hidden />
                                        <span className="min-w-0 flex-1">
                                            {u.category.name}
                                            {Number(u.committed) > 0 && (
                                                <span className="block text-[13px] text-muted">
                                                    + {formatBRL(u.committed)} comprometido
                                                </span>
                                            )}
                                        </span>
                                        <span className="font-medium tabular-nums">{formatBRL(u.spent)}</span>
                                        <button
                                            type="button"
                                            onClick={() => setEditing({ category: u.category, item: null })}
                                            className="h-10 rounded-lg px-3 text-sm font-medium text-brand hover:bg-ground"
                                        >
                                            Definir limite
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            )}

            {editing && (
                <BudgetDialog
                    key={editing.category?.id ?? 'new'}
                    month={month}
                    category={editing.category}
                    item={editing.item}
                    excludeIds={usedIds}
                    onClose={() => setEditing(null)}
                />
            )}
        </main>
    );
}

function BudgetRow({ item, month, onEdit }: { item: BudgetItem; month: string; onEdit: () => void }) {
    const amount = Number(item.amount);
    const spent = Number(item.spent);
    const committed = Number(item.committed);
    const remaining = Number(item.remaining);
    const projected = item.projected !== null ? Number(item.projected) : null;

    return (
        <li className="border-t border-divider py-3.5 first:border-t-0">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                <button type="button" onClick={onEdit} className="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:text-brand">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: item.category.color ?? '#9aa39f' }} aria-hidden />
                    <span className="truncate font-medium">{item.category.name}</span>
                    {item.source === 'MONTH' && (
                        <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[12px] text-brand-strong">só neste mês</span>
                    )}
                </button>
                <span className="text-[15px] whitespace-nowrap tabular-nums">
                    <b className="font-semibold">{formatBRL(spent)}</b>
                    <span className="text-muted"> de {formatBRL(amount)}</span>
                </span>
            </div>

            <BudgetBar amount={amount} spent={spent} committed={committed} status={item.status} className="mt-2" />

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px]">
                <span className={cn('font-medium', BUDGET_TEXT_COLOR[item.status])}>
                    {BUDGET_STATUS_LABEL[item.status]} · {item.percent}%
                    <span className="font-normal text-muted">
                        {' · '}
                        {remaining >= 0 ? `ainda cabe ${formatBRL(remaining)}` : `passou ${formatBRL(-remaining)}`}
                        {committed > 0 && ` (com ${formatBRL(committed)} comprometido)`}
                    </span>
                </span>
                <span className="flex items-center gap-3 text-muted">
                    {projected !== null && (
                        <span className={cn(projected > amount + 0.005 && 'font-medium text-expense')}>
                            No ritmo atual: {formatBRL(projected)}
                        </span>
                    )}
                    <Link
                        href={`/lancamentos?mes=${month}&categoria=${item.category.id}`}
                        className="font-medium text-brand hover:underline"
                    >
                        Ver lançamentos
                    </Link>
                </span>
            </div>
        </li>
    );
}