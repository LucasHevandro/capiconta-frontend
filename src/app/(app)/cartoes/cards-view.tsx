'use client';

import { useState } from 'react';
import { ArrowLeft, CreditCard, Pencil, Plus } from 'lucide-react';
import { useCards } from '@/hooks/cards/use-cards';
import { useDetailParam } from '@/hooks/use-detail-param';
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
    const { transaction: transactionRepository } = useRepositories();
    // ?cartao=<id>: no celular abre a fatura como tela própria
    const detail = useDetailParam('cartao');

    const cards = useCards(true);
    const active = cards.data?.filter((c) => !c.archived) ?? [];
    const archived = cards.data?.filter((c) => c.archived) ?? [];

    const selected = cards.data?.find((c) => c.id === detail.value) ?? active[0] ?? null;
    // Celular com um cartão aberto: mostra só a fatura dele
    const showingDetail = Boolean(detail.value && selected);

    const [cardForm, setCardForm] = useState<{ card: Card | null } | null>(null);
    const [purchase, setPurchase] = useState<PurchaseDialog>(null);
    const [openError, setOpenError] = useState<string | null>(null);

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
            {showingDetail && (
                <button
                    type="button"
                    onClick={detail.close}
                    className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-brand hover:underline lg:hidden"
                >
                    <ArrowLeft className="size-4" aria-hidden />
                    Cartões
                </button>
            )}

            <header className={cn('flex flex-wrap items-center justify-between gap-3', showingDetail && 'max-lg:hidden')}>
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
                    {/* No celular, "Nova compra" fica dentro do cartão aberto */}
                    {selected && !selected.archived && (
                        <button
                            type="button"
                            onClick={() => setPurchase({ transaction: null })}
                            className="hidden h-11 items-center gap-2 rounded-xl border border-field bg-surface px-4 font-medium hover:border-brand-strong lg:inline-flex"
                        >
                            <Plus className="size-5" aria-hidden />
                            Nova compra
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setCardForm({ card: null })}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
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
                <section
                    aria-label="Seus cartões"
                    className={cn('grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3.5', showingDetail && 'max-lg:hidden')}
                >
                    {active.map((c) => (
                        <CardTile key={c.id} card={c} selected={c.id === selected?.id} onSelect={() => detail.open(c.id)} />
                    ))}
                </section>
            )}

            {selected && (
                <div className={cn('flex flex-col gap-3', !showingDetail && 'max-lg:hidden')}>
                    {/* Celular: nome do cartão como título da tela */}
                    <div className="flex items-center gap-2.5 lg:hidden">
                        <span
                            className="h-8 w-1.5 shrink-0 rounded-full dark:ring-1 dark:ring-white/25"
                            style={{ background: cardColor(selected.color) }}
                            aria-hidden
                        />
                        <h1 className="min-w-0 flex-1 truncate font-display text-[26px] font-semibold tracking-tight">{selected.name}</h1>
                        {!selected.archived && (
                            <button
                                type="button"
                                onClick={() => setPurchase({ transaction: null })}
                                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-field bg-surface px-3.5 font-medium hover:border-brand-strong"
                            >
                                <Plus className="size-5" aria-hidden />
                                Compra
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm text-muted">
                            <p>
                                {/* No celular o nome já é o título da tela */}
                                <span className="max-lg:hidden">{selected.name}: fecha</span>
                                <span className="lg:hidden">Fecha</span> dia {selected.closingDay}, vence dia{' '}
                                {selected.dueDay}
                                {selected.paymentAccount && ` · pago pela ${selected.paymentAccount.name}`}
                                {selected.archived && ' · arquivado'}
                            </p>
                            {Number(selected.creditLimit) > 0 && (
                                <p className="lg:hidden">
                                    Disponível {formatBRL(selected.available)} de {formatBRL(selected.creditLimit)}
                                </p>
                            )}
                        </div>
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
                <details className={cn('rounded-2xl border border-line bg-surface px-[18px] py-3', showingDetail && 'max-lg:hidden')}>
                    <summary className="cursor-pointer text-[15px] font-medium text-muted">
                        Arquivados ({archived.length})
                    </summary>
                    <ul className="mt-2">
                        {archived.map((c) => (
                            <li key={c.id} className="border-t border-divider first:border-t-0">
                                <button
                                    type="button"
                                    onClick={() => detail.open(c.id)}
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
                    onCreated={(card) => detail.open(card.id)}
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
                // A seleção só aparece no computador; no celular o cartão abre em outra tela
                selected ? 'border border-line hover:border-field lg:border-2 lg:border-brand-strong' : 'border border-line hover:border-field',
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