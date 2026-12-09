'use client';

import Link from 'next/link';
import { CalendarClock, CreditCard, HandCoins, Plus, Repeat, type LucideIcon } from 'lucide-react';
import { useMe } from '@/hooks/auth/use-auth';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCards } from '@/hooks/cards/use-cards';
import { useBudget } from '@/hooks/budgets/use-budgets';
import { useGoals } from '@/hooks/goals/use-goals';
import { useForecast } from '@/hooks/forecast/use-forecast';
import { useOverview } from '@/hooks/overview/use-overview';
import { useMonthSummary } from '@/hooks/transactions/use-transactions';
import { BUDGET_TEXT_COLOR, BudgetBar } from '@/components/budget/budget-bar';
import { GoalProgressBar, TONE_CLASS, goalStatusLine } from '@/components/goal/goal-progress';
import { currentMonth, formatBRL, formatDayMonth, monthName } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ACCOUNT_TYPE_LABEL, isCardAccount } from '@/core/domain/account/account.types';
import { INVOICE_STATUS_LABEL } from '@/core/domain/card/card.types';
import type { UpcomingItem, UpcomingKind } from '@/core/domain/overview/overview.types';
import { NoIncomeHint, forecastHasNoIncome } from '@/components/forecast/no-income-hint';
import { BalanceChart } from '../previsao/balance-chart';

const FORECAST_PARAMS = { months: 6 };

const UPCOMING_KIND: Record<UpcomingKind, { label: string; icon: LucideIcon }> = {
    RECURRENCE: { label: 'Conta fixa', icon: Repeat },
    INVOICE: { label: 'Fatura', icon: CreditCard },
    DEBT: { label: 'Dívida', icon: HandCoins },
    PLANNED: { label: 'Previsto', icon: CalendarClock },
};

/** Onde cada item das próximas contas é resolvido */
function upcomingHref(item: UpcomingItem) {
    switch (item.kind) {
        case 'RECURRENCE':
            return `/contas-fixas?mes=${item.month ?? item.date.slice(0, 7)}`;
        case 'INVOICE':
            return `/cartoes?cartao=${item.refId}`;
        case 'DEBT':
            return `/dividas?divida=${item.refId}`;
        case 'PLANNED':
            return `/lancamentos?mes=${item.date.slice(0, 7)}`;
    }
}

const cardClass = 'rounded-2xl border border-line bg-surface p-5';

export function InicioView() {
    const month = currentMonth();
    const { data: user } = useMe();
    const accounts = useAccounts();
    const cards = useCards();
    const summary = useMonthSummary(month);
    const budget = useBudget(month);
    const goals = useGoals();
    const forecast = useForecast(FORECAST_PARAMS);
    const overview = useOverview();

    // Saldo é dinheiro nas contas; cartão é dívida de curto prazo e aparece à parte
    const moneyAccounts = accounts.data?.filter((a) => !isCardAccount(a)) ?? [];
    const total = moneyAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
    const firstName = user?.name.split(' ')[0];

    const pending = (cards.data ?? [])
        .flatMap((c) => c.pendingInvoices.map((i) => ({ ...i, cardName: c.name })))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const pendingTotal = pending.reduce((sum, i) => sum + Number(i.remaining), 0);
    const openTotal = (cards.data ?? []).reduce((sum, c) => sum + Number(c.currentInvoice.remaining), 0);

    // As 4 categorias mais perto de estourar (o backend já ordena)
    const topBudgets = budget.data?.items.slice(0, 4) ?? [];
    const activeGoals = goals.data?.filter((g) => g.status === 'ACTIVE') ?? [];

    const f = forecast.data;
    const lowestNegative = f ? Number(f.lowest.balance) < 0 : false;
    const o = overview.data;

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-6 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-[15px] text-muted">Olá{firstName ? `, ${firstName}` : ''}</p>
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Visão geral</h1>
                </div>
                {/* No celular o "+" da barra inferior faz o mesmo */}
                <Link
                    href="/lancamentos?novo=1"
                    className="hidden h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover lg:inline-flex"
                >
                    <Plus className="size-5" aria-hidden />
                    Novo lançamento
                </Link>
            </header>

            <section aria-label="Resumo" className="grid grid-cols-2 gap-2.5 max-sm:[&>:last-child:nth-child(even)]:col-span-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] sm:gap-3.5">
                <div className="col-span-2 rounded-2xl bg-forest px-4 py-3.5 text-white max-sm:order-first sm:col-span-1 sm:px-5 sm:py-[18px]">
                    <div className="text-[13px] text-forest-muted sm:text-sm">Saldo em contas hoje</div>
                    <div className="mt-1 font-display text-[28px] leading-tight font-semibold sm:text-[32px]">{formatBRL(total)}</div>
                </div>
                <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                    <div className="text-[13px] text-muted sm:text-sm">Entradas em {monthName(month)}</div>
                    <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px] text-income">
                        {summary.data ? formatBRL(summary.data.income.total) : '—'}
                    </div>
                </div>
                <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                    <div className="text-[13px] text-muted sm:text-sm">Saídas em {monthName(month)}</div>
                    <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px] text-expense">
                        {summary.data ? formatBRL(summary.data.expense.total) : '—'}
                    </div>
                    {summary.data && Number(summary.data.expense.pending) > 0 && (
                        <div className="mt-1 text-xs sm:text-[13px] text-muted">
                            {formatBRL(summary.data.expense.pending)} ainda a pagar
                        </div>
                    )}
                </div>
                {cards.data && cards.data.length > 0 && (
                    <Link href="/cartoes" className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px] hover:border-field">
                        <div className="text-[13px] text-muted sm:text-sm">Faturas fechadas a pagar</div>
                        <div
                            className={cn(
                                'mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]',
                                pending.some((i) => i.status === 'OVERDUE') && 'text-expense',
                            )}
                        >
                            {formatBRL(pendingTotal)}
                        </div>
                        <div className="mt-1 text-xs sm:text-[13px] text-muted">
                            {pending[0] ? `${pending[0].cardName} vence ${formatDayMonth(pending[0].dueDate)}` : 'nenhuma fechada'}
                            {openTotal > 0 && ` · ${formatBRL(openTotal)} em faturas abertas`}
                        </div>
                    </Link>
                )}
            </section>

            <div className="flex flex-wrap items-start gap-5">
                {/* Coluna principal */}
                <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
                    <section className={cardClass}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h2 className="font-display text-xl font-semibold">Saldo nos próximos meses</h2>
                            <Link href="/previsao" className="text-sm text-brand hover:text-brand-strong">
                                Ver previsão
                            </Link>
                        </div>
                        {f && (
                            <>
                                {forecastHasNoIncome(f) ? (
                                    <NoIncomeHint className="my-2" />
                                ) : (
                                    <p className={cn('mb-1 text-[13px]', lowestNegative ? 'font-medium text-expense' : 'text-muted')}>
                                        Mês mais apertado: {monthName(f.lowest.month)}, com {formatBRL(f.lowest.balance)}
                                        {f.firstNegativeMonth && ' · o saldo fica negativo'}
                                    </p>
                                )}
                                <BalanceChart
                                    startingBalance={Number(f.startingBalance)}
                                    points={f.items.map((i) => ({ month: i.month, balance: Number(i.endBalance) }))}
                                />
                            </>
                        )}
                        {!f && forecast.isLoading && <p className="py-6 text-muted">Calculando…</p>}
                    </section>

                    <section className={cardClass}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h2 className="font-display text-xl font-semibold">Próximas contas</h2>
                            {o && (
                                <span className="text-[13px] text-muted">
                                    próximos {o.horizonDays} dias
                                    {Number(o.upcoming.totalExpense) > 0 && ` · a pagar ${formatBRL(o.upcoming.totalExpense)}`}
                                    {Number(o.upcoming.totalIncome) > 0 && ` · a receber ${formatBRL(o.upcoming.totalIncome)}`}
                                </span>
                            )}
                        </div>
                        {o && o.upcoming.overdueCount > 0 && (
                            <p className="mt-2 rounded-xl bg-danger-bg px-3.5 py-2.5 text-sm text-danger-ink">
                                {o.upcoming.overdueCount === 1 ? '1 conta atrasada' : `${o.upcoming.overdueCount} contas atrasadas`}
                            </p>
                        )}
                        {o && o.upcoming.items.length === 0 && (
                            <p className="py-4 text-sm text-muted">Nada vence nos próximos {o.horizonDays} dias.</p>
                        )}
                        {o && o.upcoming.items.length > 0 && (
                            <ul className="mt-1">
                                {o.upcoming.items.map((item) => {
                                    const kind = UPCOMING_KIND[item.kind];
                                    const Icon = kind.icon;
                                    return (
                                        <li key={`${item.kind}-${item.refId}-${item.date}`} className="border-t border-divider first:border-t-0">
                                            <Link href={upcomingHref(item)} className="flex min-h-14 items-center gap-3 py-2.5 hover:text-brand">
                                                {/* No computador a data fica numa coluna; no celular vai para a linha de baixo */}
                                                <span
                                                    className={cn(
                                                        'hidden w-12 shrink-0 text-sm tabular-nums sm:block',
                                                        item.overdue ? 'font-semibold text-expense' : 'text-muted',
                                                    )}
                                                >
                                                    {formatDayMonth(item.date)}
                                                </span>
                                                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ground text-muted" aria-hidden>
                                                    <Icon className="size-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="line-clamp-2 leading-snug sm:line-clamp-1">{item.description}</span>
                                                    <span className={cn('block text-[13px]', item.overdue ? 'text-expense' : 'text-muted')}>
                                                        <span className={cn('tabular-nums sm:hidden', item.overdue && 'font-semibold')}>
                                                            {formatDayMonth(item.date)} ·{' '}
                                                        </span>
                                                        {kind.label}
                                                        {item.overdue && ' · atrasada'}
                                                    </span>
                                                </span>
                                                <span
                                                    className={cn(
                                                        'font-medium whitespace-nowrap tabular-nums',
                                                        item.type === 'INCOME' && 'text-income',
                                                    )}
                                                >
                                                    {item.type === 'INCOME' ? '+ ' : '− '}
                                                    {formatBRL(item.amount)}
                                                </span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {!o && overview.isLoading && <p className="py-4 text-muted">Carregando…</p>}
                    </section>

                    <section className={cardClass}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h2 className="font-display text-xl font-semibold">Gastos de {monthName(month)} por categoria</h2>
                            <Link href={`/lancamentos?mes=${month}`} className="text-sm text-brand hover:text-brand-strong">
                                Ver lançamentos
                            </Link>
                        </div>
                        {o && o.spending.items.length === 0 && (
                            <p className="py-4 text-sm text-muted">Nenhum gasto pago neste mês ainda.</p>
                        )}
                        {o && o.spending.items.length > 0 && (
                            <>
                                <p className="text-[13px] text-muted">{formatBRL(o.spending.total)} gastos até agora</p>
                                <ul className="mt-3 flex flex-col gap-2.5">
                                    {o.spending.items.map((s) => {
                                        const name = s.others ? 'Outras' : (s.category?.name ?? 'Sem categoria');
                                        return (
                                            <li key={s.category?.id ?? name} className="grid grid-cols-[minmax(0,8.5em)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                                                <span className="truncate">{name}</span>
                                                <span className="h-2.5 overflow-hidden rounded-full bg-divider" aria-hidden>
                                                    <span
                                                        className="block h-full rounded-full"
                                                        style={{ width: `${Math.max(2, s.percent)}%`, background: s.category?.color ?? '#9aa39f' }}
                                                    />
                                                </span>
                                                <span className="text-right whitespace-nowrap tabular-nums">
                                                    {formatBRL(s.amount)} <span className="text-muted">· {s.percent}%</span>
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </>
                        )}
                    </section>

                    <section className={cardClass}>
                        <div className="mb-1 flex items-baseline justify-between">
                            <h2 className="font-display text-xl font-semibold">Orçamento de {monthName(month)}</h2>
                            <Link href="/orcamento" className="text-sm text-brand hover:text-brand-strong">
                                {topBudgets.length > 0 ? 'Ver tudo' : 'Definir limites'}
                            </Link>
                        </div>
                        {budget.data && topBudgets.length === 0 && (
                            <p className="py-2 text-sm text-muted">
                                Nenhum limite definido. Com um orçamento por categoria, aqui aparecem as que estão mais perto de
                                estourar.
                            </p>
                        )}
                        {budget.data && topBudgets.length > 0 && (
                            <>
                                <p className="text-[13px] text-muted">
                                    {formatBRL(budget.data.totals.spent)} de {formatBRL(budget.data.totals.budgeted)} orçados
                                    {budget.data.totals.dailyAllowance !== null &&
                                        (Number(budget.data.totals.dailyAllowance) > 0
                                            ? ` · ${formatBRL(budget.data.totals.dailyAllowance)} por dia até o fim do mês`
                                            : ' · sem folga até o fim do mês')}
                                </p>
                                <ul className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-6">
                                    {topBudgets.map((item) => (
                                        <li key={item.category.id} className="py-2.5">
                                            <div className="flex items-baseline justify-between gap-3 text-[15px]">
                                                <span className="truncate">{item.category.name}</span>
                                                <span className={cn('text-sm font-medium tabular-nums', BUDGET_TEXT_COLOR[item.status])}>
                                                    {item.percent}%
                                                </span>
                                            </div>
                                            <BudgetBar
                                                amount={Number(item.amount)}
                                                spent={Number(item.spent)}
                                                committed={Number(item.committed)}
                                                status={item.status}
                                                className="mt-1.5 h-2"
                                            />
                                            <div className="mt-1 text-[13px] text-muted tabular-nums">
                                                {formatBRL(item.spent)} de {formatBRL(item.amount)}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </section>
                </div>

                {/* Coluna lateral */}
                <aside className="flex flex-[1_1_300px] flex-col gap-5">
                    <section className={cardClass}>
                        <div className="mb-2 flex items-baseline justify-between">
                            <h2 className="font-display text-xl font-semibold">Contas</h2>
                            <Link href="/configuracoes" className="text-sm text-brand hover:text-brand-strong">
                                Gerenciar
                            </Link>
                        </div>
                        {accounts.isLoading && <p className="py-4 text-muted">Carregando…</p>}
                        {moneyAccounts.map((a) => (
                            <div key={a.id} className="flex items-center justify-between gap-3 border-t border-divider py-3">
                                <span className="min-w-0">
                                    <span className="block truncate">{a.name}</span>
                                    <span className="block text-[13px] text-muted">{ACCOUNT_TYPE_LABEL[a.type]}</span>
                                </span>
                                <span className="font-medium whitespace-nowrap tabular-nums">{formatBRL(a.balance)}</span>
                            </div>
                        ))}
                    </section>

                    {cards.data && cards.data.length > 0 && (
                        <section className={cardClass}>
                            <div className="mb-2 flex items-baseline justify-between">
                                <h2 className="font-display text-xl font-semibold">Cartões</h2>
                                <Link href="/cartoes" className="text-sm text-brand hover:text-brand-strong">
                                    Ver faturas
                                </Link>
                            </div>
                            {cards.data.map((c) => (
                                <Link
                                    key={c.id}
                                    href={`/cartoes?cartao=${c.id}`}
                                    className="flex items-center justify-between gap-3 border-t border-divider py-3 hover:text-brand"
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate">{c.name}</span>
                                        <span className="block text-[13px] text-muted">
                                            {monthName(c.currentInvoice.month)} ·{' '}
                                            {INVOICE_STATUS_LABEL[c.currentInvoice.status].toLowerCase()} · disponível{' '}
                                            {formatBRL(c.available)}
                                        </span>
                                    </span>
                                    <span className="font-medium whitespace-nowrap tabular-nums">
                                        {formatBRL(c.currentInvoice.total)}
                                    </span>
                                </Link>
                            ))}
                        </section>
                    )}

                    <section className={cardClass}>
                        <div className="mb-2 flex items-baseline justify-between">
                            <h2 className="font-display text-xl font-semibold">Metas</h2>
                            <Link href="/metas" className="text-sm text-brand hover:text-brand-strong">
                                {activeGoals.length > 0 ? 'Ver metas' : 'Criar meta'}
                            </Link>
                        </div>
                        {goals.data && activeGoals.length === 0 && (
                            <p className="text-sm text-muted">
                                Nenhuma meta ativa. Uma boa primeira é a reserva de emergência.
                            </p>
                        )}
                        {activeGoals.slice(0, 3).map((g) => {
                            const line = goalStatusLine(g);
                            return (
                                <Link key={g.id} href="/metas" className="block border-t border-divider py-3 first:border-t-0 hover:text-brand">
                                    <span className="flex items-baseline justify-between gap-3">
                                        <span className="truncate">{g.name}</span>
                                        <span className="text-sm text-muted tabular-nums">{g.percent}%</span>
                                    </span>
                                    <GoalProgressBar goal={g} className="mt-1.5 h-2" />
                                    <span className="mt-1 block text-[13px] text-muted tabular-nums">
                                        {formatBRL(g.saved)} de {formatBRL(g.targetAmount)}
                                    </span>
                                    <span className={cn('block text-[13px]', TONE_CLASS[line.tone])}>{line.text}</span>
                                </Link>
                            );
                        })}
                    </section>
                </aside>
            </div>
        </main>
    );
}