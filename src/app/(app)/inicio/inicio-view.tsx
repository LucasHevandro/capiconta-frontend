'use client';

import Link from 'next/link';
import { useMe } from '@/hooks/auth/use-auth';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCards } from '@/hooks/cards/use-cards';
import { useBudget } from '@/hooks/budgets/use-budgets';
import { BUDGET_TEXT_COLOR, BudgetBar } from '@/components/budget/budget-bar';
import { useMonthSummary } from '@/hooks/transactions/use-transactions';
import { currentMonth, formatBRL, formatDayMonth, monthName } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ACCOUNT_TYPE_LABEL, isCardAccount } from '@/core/domain/account/account.types';
import { INVOICE_STATUS_LABEL } from '@/core/domain/card/card.types';

export function InicioView() {
    const month = currentMonth();
    const { data: user } = useMe();
    const accounts = useAccounts();
    const cards = useCards();
    const summary = useMonthSummary(month);
    const budget = useBudget(month);
    // As 4 categorias mais perto de estourar (o backend já ordena)
    const topBudgets = budget.data?.items.slice(0, 4) ?? [];

    // Saldo é dinheiro nas contas; cartão é dívida de curto prazo e aparece à parte
    const moneyAccounts = accounts.data?.filter((a) => !isCardAccount(a)) ?? [];
    const total = moneyAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
    const firstName = user?.name.split(' ')[0];

    const pending = (cards.data ?? [])
        .flatMap((c) => c.pendingInvoices.map((i) => ({ ...i, cardName: c.name })))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const pendingTotal = pending.reduce((sum, i) => sum + Number(i.remaining), 0);
    const openTotal = (cards.data ?? []).reduce((sum, c) => sum + Number(c.currentInvoice.remaining), 0);

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 pt-7 pb-12 sm:px-8 lg:px-10">
            <header>
                <p className="text-[15px] text-muted">Olá{firstName ? `, ${firstName}` : ''}</p>
                <h1 className="font-display text-[36px] font-semibold tracking-tight">Visão geral</h1>
            </header>

            <section aria-label="Resumo" className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
                <div className="rounded-2xl bg-forest px-5 py-[18px] text-white">
                    <div className="text-sm text-[#a9bdb3]">Saldo em contas hoje</div>
                    <div className="mt-1.5 font-display text-[32px] font-semibold">{formatBRL(total)}</div>
                </div>
                <div className="rounded-2xl border border-line bg-surface px-5 py-[18px]">
                    <div className="text-sm text-muted">Entradas em {monthName(month)}</div>
                    <div className="mt-1.5 font-display text-[28px] font-semibold text-income">
                        {summary.data ? formatBRL(summary.data.income.total) : '—'}
                    </div>
                </div>
                <div className="rounded-2xl border border-line bg-surface px-5 py-[18px]">
                    <div className="text-sm text-muted">Saídas em {monthName(month)}</div>
                    <div className="mt-1.5 font-display text-[28px] font-semibold text-expense">
                        {summary.data ? formatBRL(summary.data.expense.total) : '—'}
                    </div>
                    {summary.data && Number(summary.data.expense.pending) > 0 && (
                        <div className="mt-1 text-[13px] text-muted">
                            {formatBRL(summary.data.expense.pending)} ainda a pagar
                        </div>
                    )}
                </div>
                {cards.data && cards.data.length > 0 && (
                    <Link
                        href="/cartoes"
                        className="rounded-2xl border border-line bg-surface px-5 py-[18px] hover:border-field"
                    >
                        <div className="text-sm text-muted">Faturas fechadas a pagar</div>
                        <div
                            className={cn(
                                'mt-1.5 font-display text-[28px] font-semibold',
                                pending.some((i) => i.status === 'OVERDUE') && 'text-expense',
                            )}
                        >
                            {formatBRL(pendingTotal)}
                        </div>
                        <div className="mt-1 text-[13px] text-muted">
                            {pending[0]
                                ? `${pending[0].cardName} vence ${formatDayMonth(pending[0].dueDate)}`
                                : 'nenhuma fechada'}
                            {openTotal > 0 && ` · ${formatBRL(openTotal)} em faturas abertas`}
                        </div>
                    </Link>
                )}
            </section>

            <div className="flex flex-wrap items-start gap-5">
                <section className="flex-[1_1_340px] rounded-2xl border border-line bg-surface p-5">
                    <div className="mb-2 flex items-baseline justify-between">
                        <h2 className="font-display text-xl font-semibold">Contas</h2>
                        <Link href="/lancamentos" className="text-sm text-brand hover:text-forest">
                            Ver lançamentos
                        </Link>
                    </div>
                    {accounts.isLoading && <p className="py-4 text-muted">Carregando…</p>}
                    {moneyAccounts.map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-3 border-t border-[#eeede7] py-3">
                            <span>
                                {a.name}
                                <span className="block text-[13px] text-muted">{ACCOUNT_TYPE_LABEL[a.type]}</span>
                            </span>
                            <span className="font-medium whitespace-nowrap tabular-nums">{formatBRL(a.balance)}</span>
                        </div>
                    ))}
                </section>

                {cards.data && cards.data.length > 0 && (
                    <section className="flex-[1_1_340px] rounded-2xl border border-line bg-surface p-5">
                        <div className="mb-2 flex items-baseline justify-between">
                            <h2 className="font-display text-xl font-semibold">Cartões</h2>
                            <Link href="/cartoes" className="text-sm text-brand hover:text-forest">
                                Ver faturas
                            </Link>
                        </div>
                        {cards.data.map((c) => (
                            <Link
                                key={c.id}
                                href={`/cartoes?cartao=${c.id}`}
                                className="flex items-center justify-between gap-3 border-t border-[#eeede7] py-3 hover:text-brand"
                            >
                                <span>
                                    {c.name}
                                    <span className="block text-[13px] text-muted">
                                        Fatura de {monthName(c.currentInvoice.month)} ·{' '}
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
            </div>

            <section className="rounded-2xl border border-line bg-surface p-5">
                <div className="mb-1 flex items-baseline justify-between">
                    <h2 className="font-display text-xl font-semibold">Orçamento de {monthName(month)}</h2>
                    <Link href="/orcamento" className="text-sm text-brand hover:text-forest">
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
                                ` · ${formatBRL(budget.data.totals.dailyAllowance)} por dia até o fim do mês`}
                        </p>
                        <ul className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-6">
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

            <p className="text-sm text-muted">
                A visão geral completa do protótipo, com previsão, categorias e próximas contas, chega nas próximas fatias.
            </p>
        </main>
    );
}