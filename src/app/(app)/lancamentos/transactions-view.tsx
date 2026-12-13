'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, FileUp, Plus, Search } from 'lucide-react';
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

const selectClass = 'h-11 w-full min-w-0 rounded-[10px] border border-field bg-surface px-2.5 text-base sm:w-auto';

type DialogState = { open: false } | { open: true; transaction: Transaction | null };

const PAGE_SIZE = 50;

/** Situações que valem um aviso embaixo da descrição. */
function transactionTags(t: Transaction) {
    return [
        !t.paid && (t.type === 'INCOME' ? 'A receber' : 'A pagar'),
        t.installment && `Parcela ${t.installment.number}/${t.installment.total}`,
        t.invoiceMonth && t.type !== 'TRANSFER' && `Fatura de ${monthName(t.invoiceMonth)}`,
        t.type === 'TRANSFER' && t.destinationAccount?.type === 'CREDIT_CARD' && 'Pagamento de fatura',
        t.payslip ? 'Holerite' : t.recurrenceId && 'Conta fixa',
        t.isDebtPayment && 'Pagamento de dívida',
        t.isGoalContribution && 'Meta',
    ].filter((tag): tag is string => Boolean(tag));
}

function categoryLabel(t: Transaction) {
    if (t.category) return t.category.name;
    return t.type === 'TRANSFER' ? 'Transferência' : 'Sem categoria';
}

function accountLabel(t: Transaction) {
    return t.destinationAccount ? `${t.account.name} → ${t.destinationAccount.name}` : t.account.name;
}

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
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Lançamentos</h1>
                <div className="flex flex-wrap items-center gap-2.5">
                    <MonthSwitcher month={month} onChange={(m) => replaceParams((p) => p.set('mes', m))} />
                    <Link
                        href="/lancamentos/importar"
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong px-4 font-medium hover:bg-hover"
                    >
                        <FileUp className="size-5" aria-hidden />
                        Importar extrato
                    </Link>
                    {/* No celular o "+" da barra inferior faz o mesmo */}
                    <button
                        type="button"
                        onClick={() => setDialog({ open: true, transaction: null })}
                        className="hidden h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover lg:inline-flex"
                    >
                        <Plus className="size-5" aria-hidden />
                        Novo lançamento
                    </button>
                </div>
            </header>

            {/* Filtros */}
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                <div
                    role="group"
                    aria-label="Tipo"
                    className="col-span-2 -mx-4 flex overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
                >
                    <div className="flex shrink-0 rounded-xl bg-segment p-1">
                        {TYPE_FILTERS.map((f) => (
                            <button
                                key={f.value}
                                type="button"
                                aria-pressed={type === f.value}
                                onClick={() => setType(f.value)}
                                className={cn(
                                    'h-10 rounded-[9px] px-3.5 text-[15px] whitespace-nowrap',
                                    type === f.value ? 'bg-surface font-semibold text-ink' : 'text-ink-soft hover:text-ink',
                                )}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                <label className="relative col-span-2 sm:flex-[1_1_200px]">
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

                <label className="min-w-0">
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

                <label className="min-w-0">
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
                <div className="rounded-[14px] border border-line bg-surface px-4 py-3 sm:px-[18px] sm:py-3.5">
                    <dl className="grid grid-cols-3 gap-3 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2 sm:text-[15px]">
                        <div className="min-w-0 sm:flex sm:gap-1.5">
                            <dt className="text-[13px] text-muted sm:text-[15px] sm:text-ink">Entradas</dt>
                            <dd className="truncate font-semibold text-income tabular-nums">{formatBRL(summary.data.income.total)}</dd>
                        </div>
                        <div className="min-w-0 sm:flex sm:gap-1.5">
                            <dt className="text-[13px] text-muted sm:text-[15px] sm:text-ink">Saídas</dt>
                            <dd className="truncate font-semibold text-expense tabular-nums">{formatBRL(summary.data.expense.total)}</dd>
                        </div>
                        <div className="min-w-0 sm:flex sm:gap-1.5">
                            <dt className="text-[13px] text-muted sm:text-[15px] sm:text-ink">Resultado</dt>
                            <dd className="truncate font-semibold tabular-nums">{formatBRL(summary.data.result)}</dd>
                        </div>
                    </dl>
                    <p className="mt-2 text-[13px] text-muted sm:mt-1.5">
                        {page && (
                            <>
                                {page.total} {page.total === 1 ? 'lançamento' : 'lançamentos'}
                                {hasFilters ? ' com esses filtros' : ''}
                            </>
                        )}
                        {Number(summary.data.expense.pending) > 0 && (
                            <> · {formatBRL(summary.data.expense.pending)} a pagar</>
                        )}
                    </p>
                </div>
            )}

            {/* Lista */}
            <section className="rounded-2xl border border-line bg-surface px-4 py-1.5 sm:px-[18px]">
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
                                className="font-medium text-brand hover:text-brand-strong"
                            >
                                Lançar o primeiro
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Celular: lista com o valor sempre à vista */}
                        <ul className={cn('sm:hidden', transactions.isFetching && 'opacity-60')}>
                            {page?.items.map((t) => {
                                const tags = transactionTags(t);
                                return (
                                    <li key={t.id} className="border-t border-divider first:border-t-0">
                                        <button
                                            type="button"
                                            onClick={() => setDialog({ open: true, transaction: t })}
                                            className="flex w-full items-start gap-3 py-3 text-left"
                                        >
                                            <span
                                                className="mt-1.5 size-2.5 shrink-0 rounded-full"
                                                style={{ background: t.category?.color ?? '#c9c6bb' }}
                                                aria-hidden
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="line-clamp-2 leading-snug">{t.description}</span>
                                                <span className="mt-0.5 block truncate text-[13px] text-muted">
                                                    {formatDayMonth(t.date)} · {categoryLabel(t)} · {accountLabel(t)}
                                                </span>
                                                {tags.length > 0 && (
                                                    <span className="block truncate text-[13px] text-muted">{tags.join(' · ')}</span>
                                                )}
                                            </span>
                                            <span
                                                className={cn(
                                                    'shrink-0 pt-px font-medium whitespace-nowrap tabular-nums',
                                                    t.type === 'INCOME' && 'text-income',
                                                    !t.paid && 'text-muted',
                                                )}
                                            >
                                                {amountLabel(t)}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>

                        <table className={cn('hidden w-full border-collapse text-[15px] sm:table', transactions.isFetching && 'opacity-60')}>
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
                                    <tr key={t.id} className="border-t border-divider">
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
                                                const tags = transactionTags(t);
                                                return tags.length > 0 ? (
                                                    <span className="block text-[13px] text-muted">{tags.join(' · ')}</span>
                                                ) : null;
                                            })()}
                                        </td>
                                        <td className="px-1.5 py-[11px]">
                                            {t.category ? (
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-chip px-2.5 py-[3px] text-[13px] whitespace-nowrap">
                                                    <span className="size-2 rounded-full" style={{ background: t.category.color ?? '#9aa39f' }} aria-hidden />
                                                    {t.category.name}
                                                </span>
                                            ) : (
                                                <span className="text-[13px] text-muted">{categoryLabel(t)}</span>
                                            )}
                                        </td>
                                        <td className="px-1.5 py-[11px] whitespace-nowrap text-muted">
                                            {accountLabel(t)}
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
                    </>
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
                            className="inline-flex h-11 items-center gap-1 rounded-xl border border-field bg-surface px-3.5 font-medium hover:border-brand-strong disabled:opacity-40"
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
                            className="inline-flex h-11 items-center gap-1 rounded-xl border border-field bg-surface px-3.5 font-medium hover:border-brand-strong disabled:opacity-40"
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