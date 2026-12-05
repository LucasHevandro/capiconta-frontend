'use client';

import Link from 'next/link';
import { useMe } from '@/hooks/auth/use-auth';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useMonthSummary } from '@/hooks/transactions/use-transactions';
import { currentMonth, formatBRL, monthName } from '@/lib/format';
import { ACCOUNT_TYPE_LABEL } from '@/core/domain/account/account.types';

export function InicioView() {
    const month = currentMonth();
    const { data: user } = useMe();
    const accounts = useAccounts();
    const summary = useMonthSummary(month);

    const total = accounts.data?.reduce((sum, a) => sum + Number(a.balance), 0) ?? 0;
    const firstName = user?.name.split(' ')[0];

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
            </section>

            <section className="rounded-2xl border border-line bg-surface p-5">
                <div className="mb-2 flex items-baseline justify-between">
                    <h2 className="font-display text-xl font-semibold">Contas</h2>
                    <Link href="/lancamentos" className="text-sm text-brand hover:text-forest">
                        Ver lançamentos
                    </Link>
                </div>
                {accounts.isLoading && <p className="py-4 text-muted">Carregando…</p>}
                {accounts.data?.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-3 border-t border-[#eeede7] py-3">
                        <span>
                            {a.name}
                            <span className="block text-[13px] text-muted">{ACCOUNT_TYPE_LABEL[a.type]}</span>
                        </span>
                        <span className="font-medium whitespace-nowrap tabular-nums">{formatBRL(a.balance)}</span>
                    </div>
                ))}
            </section>

            <p className="text-sm text-muted">
                A visão geral completa do protótipo, com previsão, categorias e próximas contas, chega nas próximas fatias.
            </p>
        </main>
    );
}