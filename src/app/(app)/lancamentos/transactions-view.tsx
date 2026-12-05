'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { MonthSwitcher } from '@/components/ui/month-switcher';
import { useTransactions, useMonthSummary } from '@/hooks/transactions/use-transactions';
import { useCategories } from '@/hooks/categories/use-categories';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { currentMonth, formatBRL, formatDayMonth, isValidMonth, monthName } from '@/lib/format';
import { getErrorMessage, cn } from '@/lib/utils';
import type { Transaction, TransactionType } from '@/core/domain/transaction/transaction.types';
import { TransactionFormDialog } from './transaction-form-dialog';

const TYPE_FILTERS: { value: TransactionType | 'ALL'; label: string }[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'INCOME', label: 'Entradas' },
    { value: 'EXPENSE', label: 'Saídas' },
    { value: 'TRANSFER', label: 'Transferências' },
];

const selectClass = 'h-11 rounded-[10px] border border-field bg-surface px-2.5 text-base';

type DialogState = { open: false } | { open: true; transaction: Transaction | null };

const PAGE_SIZE = 50;

function amountLabel(t: Transaction) {
    if (t.type === 'INCOME') return `+ ${formatBRL(t.amount)}`;
    if (t.type === 'EXPENSE') return `− ${formatBRL(t.amount)}`;
    return formatBRL(t.amount);
}

export function TransactionsView() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const monthParam = searchParams.get('mes');
    const month = isValidMonth(monthParam) ? monthParam : currentMonth();

    const [type, setType] = useState<TransactionType | 'ALL'>('ALL');
    // ?categoria= vem do Orçamento ("ver lançamentos" de uma categoria)
    const [categoryId, setCategoryId] = useState(searchParams.get('categoria') ?? '');
    const [accountId, setAccountId] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const search = useDebouncedValue(searchInput.trim());
    const [dialog, setDialog] = useState<DialogState>({ open: false });

    const filters = {
        month,
        type: type === 'ALL' ? undefined : type,
        categoryId: categoryId || undefined,
        accountId: accountId || undefined,
        search: search || undefined,
    };
    // A página volta para a 1 sempre que mês ou filtros mudam (sem efeito: a página
    // guardada só vale para a combinação de filtros em que foi escolhida)
    const filtersKey = JSON.stringify(filters);
    const [pageState, setPageState] = useState({ key: filtersKey, page: 1 });
    const currentPage = pageState.key === filtersKey ? pageState.page : 1;
    const goToPage = (page: number) => {
        setPageState({ key: filtersKey, page });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const transactions = useTransactions({ ...filters, page: currentPage, limit: PAGE_SIZE });
    const summary = useMonthSummary(month);
    const categories = useCategories();
    const accounts = useAccounts();

    function replaceParams(change: (params: URLSearchParams) => void) {
        const params = new URLSearchParams(searchParams);
        change(params);
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }

    // "+" da barra do celular (e outros atalhos) chegam como ?novo=1: o formulário abre
    // direto pela URL, e fechar limpa o parâmetro
    const newFromUrl = searchParams.get('novo') === '1';
    const activeDialog: DialogState = dialog.open
        ? dialog
        : newFromUrl
            ? { open: true, transaction: null }
            : { open: false };

    function closeDialog() {
        setDialog({ open: false });
        if (newFromUrl) replaceParams((p) => p.delete('novo'));
    }

    const hasFilters = type !== 'ALL' || categoryId || accountId || search;
    const page = transactions.data;

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 pt-7 pb-12 sm:px-8 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-[36px] font-semibold tracking-tight">Lançamentos</h1>
                <div className="flex flex-wrap items-center gap-2.5">
                    <MonthSwitcher month={month} onChange={(m) => replaceParams((p) => p.set('mes', m))} />
                    <button
                        type="button"
                        onClick={() => setDialog({ open: true, transaction: null })}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-forest px-[18px] font-medium text-white hover:bg-forest-2"
                    >
                        <Plus className="size-5" aria-hidden />
                        Novo lançamento
                    </button>
                </div>
            </header>

            {/* Filtros */}
            <div className="flex flex-wrap items-center gap-2.5">
                <div role="group" aria-label="Tipo" className="flex flex-wrap rounded-xl bg-[#e6e4dc] p-1">
                    {TYPE_FILTERS.map((f) => (
                        <button
                            key={f.value}
                            type="button"
                            aria-pressed={type === f.value}
                            onClick={() => setType(f.value)}
                            className={cn(
                                'h-10 rounded-[9px] px-3.5 text-[15px]',
                                type === f.value ? 'bg-surface font-semibold text-ink' : 'text-[#4a5651] hover:text-ink',
                            )}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <label className="relative flex-[1_1_200px]">
                    <span className="sr-only">Buscar descrição</span>
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
                    <input
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Buscar descrição"
                        className="h-11 w-full rounded-[10px] border border-field bg-surface pr-3 pl-9 text-base"
                    />
                </label>

                <label>
                    <span className="sr-only">Categoria</span>
                    <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectClass}>
                        <option value="">Todas as categorias</option>
                        {categories.data?.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name} ({c.kind === 'INCOME' ? 'entrada' : 'saída'})
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    <span className="sr-only">Conta</span>
                    <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={selectClass}>
                        <option value="">Todas as contas</option>
                        {accounts.data?.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {/* Resumo do mês */}
            {summary.data && (
                <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-[14px] border border-line bg-surface px-[18px] py-3.5 text-[15px]">
                    <span>
                        Entradas <b className="font-semibold text-income">{formatBRL(summary.data.income.total)}</b>
                    </span>
                    <span>
                        Saídas <b className="font-semibold text-expense">{formatBRL(summary.data.expense.total)}</b>
                        {Number(summary.data.expense.pending) > 0 && (
                            <span className="text-muted"> ({formatBRL(summary.data.expense.pending)} a pagar)</span>
                        )}
                    </span>
                    <span>
                        Resultado <b className="font-semibold">{formatBRL(summary.data.result)}</b>
                    </span>
                    {page && (
                        <span className="text-muted">
                            {page.total} {page.total === 1 ? 'lançamento' : 'lançamentos'}
                            {hasFilters ? ' com esses filtros' : ''}
                        </span>
                    )}
                </div>
            )}

            {/* Lista */}
            <section className="overflow-x-auto rounded-2xl border border-line bg-surface px-[18px] py-1.5">
                {transactions.isError ? (
                    <p role="alert" className="py-8 text-center text-expense">
                        {getErrorMessage(transactions.error, 'Não foi possível carregar os lançamentos')}
                    </p>
                ) : transactions.isLoading ? (
                    <p className="py-8 text-center text-muted">Carregando…</p>
                ) : page && page.items.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-center text-muted">
                        {hasFilters ? 'Nenhum lançamento com esses filtros.' : `Nenhum lançamento em ${monthName(month)}.`}
                        {!hasFilters && (
                            <button
                                type="button"
                                onClick={() => setDialog({ open: true, transaction: null })}
                                className="font-medium text-brand hover:text-forest"
                            >
                                Lançar o primeiro
                            </button>
                        )}
                    </div>
                ) : (
                    <table className={cn('w-full min-w-[620px] border-collapse text-[15px]', transactions.isFetching && 'opacity-60')}>
                        <thead>
                            <tr className="text-left text-[13px] text-muted">
                                <th className="px-1.5 py-2.5 font-medium">Data</th>
                                <th className="px-1.5 py-2.5 font-medium">Descrição</th>
                                <th className="px-1.5 py-2.5 font-medium">Categoria</th>
                                <th className="px-1.5 py-2.5 font-medium">Conta</th>
                                <th className="px-1.5 py-2.5 text-right font-medium">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {page?.items.map((t) => (
                                <tr key={t.id} className="border-t border-[#eeede7]">
                                    <td className="px-1.5 py-[11px] whitespace-nowrap text-muted">{formatDayMonth(t.date)}</td>
                                    <td className="px-1.5 py-[11px]">
                                        <button
                                            type="button"
                                            onClick={() => setDialog({ open: true, transaction: t })}
                                            className="text-left hover:text-brand hover:underline"
                                        >
                                            {t.description}
                                        </button>
                                        {(() => {
                                            const tags = [
                                                !t.paid && (t.type === 'INCOME' ? 'A receber' : 'A pagar'),
                                                t.installment && `Parcela ${t.installment.number}/${t.installment.total}`,
                                                t.invoiceMonth &&
                                                t.type !== 'TRANSFER' &&
                                                `Fatura de ${monthName(t.invoiceMonth)}`,
                                                t.type === 'TRANSFER' &&
                                                t.destinationAccount?.type === 'CREDIT_CARD' &&
                                                'Pagamento de fatura',
                                                t.recurrenceId && 'Conta fixa',
                                                t.isDebtPayment && 'Pagamento de dívida',
                                            ].filter(Boolean);
                                            return tags.length > 0 ? (
                                                <span className="block text-[13px] text-muted">{tags.join(' · ')}</span>
                                            ) : null;
                                        })()}
                                    </td>
                                    <td className="px-1.5 py-[11px]">
                                        {t.category ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efeee7] px-2.5 py-[3px] text-[13px] whitespace-nowrap">
                                                <span className="size-2 rounded-full" style={{ background: t.category.color ?? '#9aa39f' }} aria-hidden />
                                                {t.category.name}
                                            </span>
                                        ) : (
                                            <span className="text-[13px] text-muted">Transferência</span>
                                        )}
                                    </td>
                                    <td className="px-1.5 py-[11px] whitespace-nowrap text-muted">
                                        {t.destinationAccount ? `${t.account.name} → ${t.destinationAccount.name}` : t.account.name}
                                    </td>
                                    <td
                                        className={cn(
                                            'px-1.5 py-[11px] text-right font-medium whitespace-nowrap tabular-nums',
                                            t.type === 'INCOME' && 'text-income',
                                            !t.paid && 'text-muted',
                                        )}
                                    >
                                        {amountLabel(t)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

            {page && page.total > PAGE_SIZE && (
                <nav aria-label="Páginas" className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-muted">
                        {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, page.total)} de {page.total}
                    </span>
                    <span className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={currentPage <= 1 || transactions.isFetching}
                            onClick={() => goToPage(currentPage - 1)}
                            className="inline-flex h-11 items-center gap-1 rounded-xl border border-field bg-surface px-3.5 font-medium hover:border-forest disabled:opacity-40"
                        >
                            <ChevronLeft className="size-4" aria-hidden />
                            Anterior
                        </button>
                        <span className="min-w-[4.5rem] text-center text-sm" aria-live="polite">
                            {currentPage} de {Math.ceil(page.total / PAGE_SIZE)}
                        </span>
                        <button
                            type="button"
                            disabled={currentPage * PAGE_SIZE >= page.total || transactions.isFetching}
                            onClick={() => goToPage(currentPage + 1)}
                            className="inline-flex h-11 items-center gap-1 rounded-xl border border-field bg-surface px-3.5 font-medium hover:border-forest disabled:opacity-40"
                        >
                            Próxima
                            <ChevronRight className="size-4" aria-hidden />
                        </button>
                    </span>
                </nav>
            )}

            {activeDialog.open && (
                <TransactionFormDialog
                    key={activeDialog.transaction?.id ?? 'new'}
                    open
                    transaction={activeDialog.transaction}
                    onClose={closeDialog}
                />
            )}
        </main>
    );
}