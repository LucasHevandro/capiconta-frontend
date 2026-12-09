'use client';

import { useState } from 'react';
import { useCardInvoice, useCardInvoices } from '@/hooks/cards/use-cards';
import { useDeleteTransaction } from '@/hooks/transactions/use-transactions';
import { MonthSwitcher } from '@/components/ui/month-switcher';
import { formatBRL, formatDayMonth, monthLabel, monthName } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import type { Card, InvoiceItem } from '@/core/domain/card/card.types';
import { InvoiceStatusBadge } from './invoice-status';
import { PayInvoiceDialog } from './pay-invoice-dialog';

/** Parcela, categoria e origem da compra, numa linha só */
function itemMeta(item: InvoiceItem) {
    return [
        item.installment && `Parcela ${item.installment.number}/${item.installment.total}`,
        item.category?.name,
        item.recurrenceId && 'Conta fixa',
        item.kind === 'CREDIT' && 'Estorno',
    ]
        .filter(Boolean)
        .join(' · ');
}

interface Props {
    card: Card;
    onOpenPurchase: (transactionId: string) => void;
}

export function InvoicePanel({ card, onOpenPurchase }: Props) {
    // Abre na fatura fechada mais antiga a pagar; se não houver, na atual
    const [month, setMonth] = useState(card.pendingInvoices[0]?.month ?? card.currentInvoice.month);
    const [paying, setPaying] = useState(false);
    const [confirmUndo, setConfirmUndo] = useState<string | null>(null);

    const invoices = useCardInvoices(card.id);
    const invoice = useCardInvoice(card.id, month);
    const undo = useDeleteTransaction();
    const data = invoice.data;
    const remaining = data ? Number(data.remaining) : 0;
    // Sobra de faturas anteriores (pagamento a mais, estorno) que já abate esta
    const credit = data ? Number(data.previousCredit ?? 0) : 0;

    return (
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
            {/* Linha do tempo das faturas */}
            {invoices.data && invoices.data.length > 1 && (
                <div role="group" aria-label="Faturas" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                    {invoices.data.map((i) => (
                        <button
                            key={i.month}
                            type="button"
                            aria-pressed={i.month === month}
                            onClick={() => setMonth(i.month)}
                            className={cn(
                                'flex min-w-[96px] shrink-0 flex-col items-start rounded-xl px-3 py-2 text-left',
                                i.month === month ? 'border-2 border-brand-strong bg-brand-soft' : 'border border-line hover:border-field',
                            )}
                        >
                            <span className="text-[13px] text-muted capitalize">
                                {monthName(i.month).slice(0, 3)}/{i.month.slice(2, 4)}
                            </span>
                            <span
                                className={cn(
                                    'text-sm font-semibold tabular-nums',
                                    i.status === 'OVERDUE' && 'text-expense',
                                    i.status === 'PAID' && 'text-brand',
                                )}
                            >
                                {formatBRL(i.total)}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-semibold">Fatura de {monthLabel(month).toLowerCase()}</h2>
                        {data && <InvoiceStatusBadge status={data.status} />}
                    </div>
                    {data && (
                        <p className="text-sm text-muted">
                            Fecha {formatDayMonth(data.closingDate)} · vence {formatDayMonth(data.dueDate)}
                        </p>
                    )}
                </div>
                {/* Celular: a linha do tempo acima já troca de fatura */}
                <div className={cn(invoices.data && invoices.data.length > 1 && 'max-lg:hidden')}>
                    <MonthSwitcher month={month} onChange={setMonth} />
                </div>
            </div>

            {invoice.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(invoice.error, 'Não foi possível carregar a fatura')}
                </p>
            )}

            {data && (
                <div className={cn('flex flex-col gap-4', invoice.isFetching && 'opacity-70 transition-opacity')}>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div className="flex flex-wrap gap-x-6 gap-y-1">
                            <span>
                                <span className="block text-[13px] text-muted">Total</span>
                                <span className="font-display text-[28px] font-semibold tabular-nums">{formatBRL(data.total)}</span>
                            </span>
                            {Number(data.paid) > 0 && (
                                <span>
                                    <span className="block text-[13px] text-muted">Pago</span>
                                    <span className="font-display text-[28px] font-semibold text-brand tabular-nums">
                                        {formatBRL(data.paid)}
                                    </span>
                                </span>
                            )}
                            {credit > 0 && (
                                <span>
                                    <span className="block text-[13px] text-muted">Crédito anterior</span>
                                    <span className="font-display text-[28px] font-semibold text-brand tabular-nums">
                                        − {formatBRL(credit)}
                                    </span>
                                </span>
                            )}
                            {(Number(data.paid) > 0 || credit > 0) && remaining > 0 && (
                                <span>
                                    <span className="block text-[13px] text-muted">Falta</span>
                                    <span className="font-display text-[28px] font-semibold tabular-nums">{formatBRL(remaining)}</span>
                                </span>
                            )}
                        </div>
                        {remaining > 0 && (
                            <button
                                type="button"
                                onClick={() => setPaying(true)}
                                className={cn(
                                    'h-11 rounded-xl px-[18px] font-medium',
                                    data.status === 'OPEN'
                                        ? 'border border-field hover:border-brand-strong'
                                        : 'bg-primary text-primary-ink hover:bg-primary-hover',
                                )}
                            >
                                {data.status === 'OPEN' ? 'Antecipar pagamento' : 'Pagar fatura'}
                            </button>
                        )}
                    </div>

                    {data.items.length === 0 ? (
                        <p className="py-4 text-center text-muted">Nenhuma compra nesta fatura.</p>
                    ) : (
                        <ul>
                            {data.items.map((item) => (
                                <li key={item.id} className="border-t border-divider first:border-t-0">
                                    <button
                                        type="button"
                                        onClick={() => onOpenPurchase(item.id)}
                                        className="flex min-h-14 w-full items-center gap-3 py-2.5 text-left hover:text-brand"
                                    >
                                        <span className="hidden w-11 shrink-0 text-sm text-muted tabular-nums sm:block">
                                            {formatDayMonth(item.date)}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate">{item.description}</span>
                                            <span className="block text-[13px] text-muted">
                                                {/* No celular a data vem aqui, para sobrar espaço para a descrição */}
                                                <span className="sm:hidden">
                                                    {formatDayMonth(item.date)}
                                                    {itemMeta(item) && ' · '}
                                                </span>
                                                {itemMeta(item)}
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                'font-medium whitespace-nowrap tabular-nums',
                                                item.kind === 'CREDIT' && 'text-income',
                                            )}
                                        >
                                            {item.kind === 'CREDIT' ? '+ ' : ''}
                                            {formatBRL(item.amount)}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}

                    {data.payments.length > 0 && (
                        <div className="rounded-xl bg-ground px-3.5 py-2">
                            <h3 className="py-1.5 text-sm font-semibold">Pagamentos desta fatura</h3>
                            <ul className="text-sm">
                                {data.payments.map((p) => (
                                    <li key={p.id} className="flex flex-wrap items-center gap-2 border-t border-line py-2 first:border-t-0">
                                        <span className="flex-1">
                                            {formatDayMonth(p.date)} · {p.account.name}
                                        </span>
                                        <span className="font-medium tabular-nums">{formatBRL(p.amount)}</span>
                                        {confirmUndo === p.id ? (
                                            <span className="flex gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmUndo(null)}
                                                    className="h-9 rounded-lg px-2.5 hover:bg-surface"
                                                >
                                                    Cancelar
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={undo.isPending}
                                                    onClick={() =>
                                                        undo.mutate({ id: p.id }, { onSuccess: () => setConfirmUndo(null) })
                                                    }
                                                    className="h-9 rounded-lg bg-expense px-2.5 font-semibold text-white disabled:opacity-50"
                                                >
                                                    {undo.isPending ? 'Desfazendo…' : 'Desfazer'}
                                                </button>
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setConfirmUndo(p.id)}
                                                className="h-9 rounded-lg px-2.5 font-medium text-expense hover:bg-danger-bg"
                                            >
                                                Desfazer
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                            {undo.error && (
                                <p role="alert" className="pb-2 text-sm text-danger-ink">
                                    {getErrorMessage(undo.error, 'Não foi possível desfazer o pagamento')}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {paying && data && (
                <PayInvoiceDialog card={card} invoice={data} onClose={() => setPaying(false)} />
            )}
        </section>
    );
}