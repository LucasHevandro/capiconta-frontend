'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CreditCard, Pencil, Plus } from 'lucide-react';
import { useCards } from '@/hooks/cards/use-cards';
import { useRepositories } from '@/providers/repositories.provider';
import { formatBRL, formatDayMonth, monthName } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import type { Card } from '@/core/domain/card/card.types';
import type { Transaction } from '@/core/domain/transaction/transaction.types';
import { TransactionFormDialog } from '../lancamentos/transaction-form-dialog';
import { CardFormDialog } from './card-form-dialog';
import { InvoicePanel } from './invoice-panel';
import { InvoiceStatusBadge, cardColor } from './invoice-status';

type PurchaseDialog = { transaction: Transaction | null } | null;

export function CardsView() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { transaction: transactionRepository } = useRepositories();

    const cards = useCards(true);
    const active = cards.data?.filter((c) => !c.archived) ?? [];
    const archived = cards.data?.filter((c) => c.archived) ?? [];

    const selectedId = searchParams.get('cartao');
    const selected = cards.data?.find((c) => c.id === selectedId) ?? active[0] ?? null;

    const [cardForm, setCardForm] = useState<{ card: Card | null } | null>(null);
    const [purchase, setPurchase] = useState<PurchaseDialog>(null);
    const [openError, setOpenError] = useState<string | null>(null);

    function select(id: string) {
        const params = new URLSearchParams(searchParams);
        params.set('cartao', id);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }

    async function openPurchase(id: string) {
        setOpenError(null);
        try {
            setPurchase({ transaction: await transactionRepository.get(id) });
        } catch (error) {
            setOpenError(getErrorMessage(error, 'Não foi possível abrir a compra'));
        }
    }

    const totalPending = active.reduce(
        (sum, c) => sum + c.pendingInvoices.reduce((s, i) => s + Number(i.remaining), 0),
        0,
    );

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Cartões</h1>
                    {active.length > 0 && (
                        <p className="text-sm text-muted sm:text-[15px]">
                            {totalPending > 0
                                ? `${formatBRL(totalPending)} em faturas fechadas a pagar`
                                : 'Nenhuma fatura fechada a pagar'}
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                    {selected && !selected.archived && (
                        <button
                            type="button"
                            onClick={() => setPurchase({ transaction: null })}
                            className="inline-flex h-11 items-center gap-2 rounded-xl border border-field bg-surface px-4 font-medium hover:border-brand-strong"
                        >
                            <Plus className="size-5" aria-hidden />
                            Nova compra
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setCardForm({ card: null })}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-forest px-[18px] font-medium text-white hover:bg-forest-2"
                    >
                        <CreditCard className="size-5" aria-hidden />
                        Novo cartão
                    </button>
                </div>
            </header>

            {cards.isLoading && <p className="text-muted">Carregando…</p>}
            {cards.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(cards.error, 'Não foi possível carregar os cartões')}
                </p>
            )}
            {openError && (
                <p role="alert" className={errorAlertClass}>
                    {openError}
                </p>
            )}

            {cards.data && cards.data.length === 0 && (
                <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-10 text-center">
                    <CreditCard className="size-8 text-muted" aria-hidden />
                    <h2 className="font-display text-xl font-semibold">Nenhum cartão cadastrado</h2>
                    <p className="max-w-md text-sm text-muted">
                        Cadastre seus cartões com o dia de fechamento e de vencimento. As compras caem sozinhas na fatura
                        certa, e as parceladas aparecem mês a mês.
                    </p>
                    <button
                        type="button"
                        onClick={() => setCardForm({ card: null })}
                        className="mt-2 font-medium text-brand hover:text-brand-strong"
                    >
                        Cadastrar o primeiro cartão
                    </button>
                </section>
            )}

            {active.length > 0 && (
                <section aria-label="Seus cartões" className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3.5">
                    {active.map((c) => (
                        <CardTile key={c.id} card={c} selected={c.id === selected?.id} onSelect={() => select(c.id)} />
                    ))}
                </section>
            )}

            {selected && (
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-muted">
                            {selected.name}: fecha dia {selected.closingDay}, vence dia {selected.dueDay}
                            {selected.paymentAccount && ` · pago pela ${selected.paymentAccount.name}`}
                            {selected.archived && ' · arquivado'}
                        </p>
                        <button
                            type="button"
                            onClick={() => setCardForm({ card: selected })}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-brand hover:bg-surface"
                        >
                            <Pencil className="size-4" aria-hidden />
                            Editar cartão
                        </button>
                    </div>
                    <InvoicePanel key={selected.id} card={selected} onOpenPurchase={openPurchase} />
                </div>
            )}

            {archived.length > 0 && (
                <details className="rounded-2xl border border-line bg-surface px-[18px] py-3">
                    <summary className="cursor-pointer text-[15px] font-medium text-muted">
                        Arquivados ({archived.length})
                    </summary>
                    <ul className="mt-2">
                        {archived.map((c) => (
                            <li key={c.id} className="border-t border-divider first:border-t-0">
                                <button
                                    type="button"
                                    onClick={() => select(c.id)}
                                    className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left text-muted hover:text-brand"
                                >
                                    {c.name}
                                    <span className="tabular-nums">{formatBRL(c.used)} em uso</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            {cardForm && (
                <CardFormDialog
                    key={cardForm.card?.id ?? 'new'}
                    card={cardForm.card}
                    onClose={() => setCardForm(null)}
                    onCreated={(card) => select(card.id)}
                />
            )}

            {purchase && (
                <TransactionFormDialog
                    key={purchase.transaction?.id ?? 'new'}
                    open
                    transaction={purchase.transaction}
                    defaultAccountId={selected?.id}
                    onClose={() => setPurchase(null)}
                />
            )}
        </main>
    );
}

function CardTile({ card, selected, onSelect }: { card: Card; selected: boolean; onSelect: () => void }) {
    const limit = Number(card.creditLimit);
    const used = Math.max(0, Number(card.used));
    const usedPct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
    const nextPending = card.pendingInvoices[0];

    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className={cn(
                'flex flex-col gap-3 rounded-2xl bg-surface p-[18px] text-left transition',
                selected ? 'border-2 border-brand-strong' : 'border border-line hover:border-field',
            )}
        >
            <span className="flex items-center gap-2.5">
                <span className="h-7 w-1.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25" style={{ background: cardColor(card.color) }} aria-hidden />
                <span className="min-w-0 flex-1 truncate font-display text-lg font-semibold">{card.name}</span>
                <InvoiceStatusBadge status={card.currentInvoice.status} />
            </span>

            <span>
                <span className="block text-[13px] text-muted">Fatura de {monthName(card.currentInvoice.month)}</span>
                <span className="font-display text-[26px] font-semibold tabular-nums">
                    {formatBRL(card.currentInvoice.total)}
                </span>
            </span>

            <span className="flex flex-col gap-1.5">
                <span className="h-2 rounded-full bg-divider">
                    <span
                        className={cn('block h-2 rounded-full', usedPct > 90 ? 'bg-expense' : 'bg-brand')}
                        style={{ width: `${usedPct}%` }}
                    />
                </span>
                <span className="flex justify-between gap-2 text-[13px] text-muted">
                    <span>Usado {formatBRL(used)}</span>
                    <span>Disponível {formatBRL(card.available)}</span>
                </span>
            </span>

            {nextPending && (
                <span
                    className={cn(
                        'rounded-xl px-3 py-2 text-[13px]',
                        nextPending.status === 'OVERDUE' ? 'bg-danger-bg text-danger-ink' : 'bg-warn-bg text-warn-ink',
                    )}
                >
                    {nextPending.status === 'OVERDUE' ? 'Vencida' : 'A pagar'}: fatura de {monthName(nextPending.month)},{' '}
                    {formatBRL(nextPending.remaining)} · vence {formatDayMonth(nextPending.dueDate)}
                </span>
            )}
        </button>
    );
}