'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { usePayInvoice } from '@/hooks/cards/use-cards';
import { formatAmountInput, formatBRL, formatDayMonth, monthName, parseBRL, todayISO } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import { isCardAccount } from '@/core/domain/account/account.types';
import type { Card, InvoiceDetail } from '@/core/domain/card/card.types';
import { useSubmitOnce } from '@/hooks/use-submit-once';

interface Props {
    card: Card;
    invoice: InvoiceDetail;
    onClose: () => void;
}

export function PayInvoiceDialog({ card, invoice, onClose }: Props) {
    const [amount, setAmount] = useState(formatAmountInput(invoice.remaining));
    const [date, setDate] = useState(todayISO());
    const [accountId, setAccountId] = useState(card.paymentAccount?.id ?? '');
    const [formError, setFormError] = useState<string | null>(null);

    const accounts = useAccounts();
    const pay = usePayInvoice();
    const submitOnce = useSubmitOnce();

    const options = accounts.data?.filter((a) => !isCardAccount(a)) ?? [];
    const effectiveAccountId = options.some((a) => a.id === accountId) ? accountId : (options[0]?.id ?? '');
    const remaining = Number(invoice.remaining);

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const value = parseBRL(amount);
        if (value === null || value <= 0) return setFormError('Informe um valor maior que zero.');
        if (value > remaining + 0.005) return setFormError(`O valor passa do que falta (${formatBRL(remaining)}).`);
        if (!effectiveAccountId) return setFormError('Escolha a conta que vai pagar.');
        setFormError(null);

        submitOnce((release) =>
            pay.mutate(
                { cardId: card.id, month: invoice.month, input: { amount: value, date, accountId: effectiveAccountId } },
                { onSuccess: onClose, onSettled: release },
            ),
        );
    }

    return (
        <Dialog open title={`Pagar fatura de ${monthName(invoice.month)}`} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={pay.isPending} className="flex flex-col gap-3.5">
                    <p className="text-sm text-muted">
                        {card.name} · vence {formatDayMonth(invoice.dueDate)} · falta{' '}
                        <b className="font-semibold text-ink">{formatBRL(remaining)}</b>
                    </p>

                    <label className={labelClass}>
                        Valor
                        <input
                            data-autofocus
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(amount);
                                if (value !== null) setAmount(formatAmountInput(value));
                            }}
                            className={cn(inputClass, 'h-14 font-display text-[26px]')}
                        />
                        <span className="text-[13px] font-normal text-muted">
                            Pode pagar só uma parte. O que faltar continua em aberto nesta fatura.
                        </span>
                    </label>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Data
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Pago com
                            <select
                                value={effectiveAccountId}
                                onChange={(e) => setAccountId(e.target.value)}
                                className={cn(inputClass, 'px-2')}
                            >
                                {options.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <p className="text-[13px] text-muted">
                        O pagamento é uma transferência da conta para o cartão: tira o dinheiro da conta, mas não conta como
                        gasto de novo. Os gastos já foram as compras.
                    </p>

                    {(formError || pay.error) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(pay.error, 'Não foi possível pagar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {pay.isPending ? 'Pagando…' : 'Confirmar pagamento'}
                    </button>
                </fieldset>
            </form>
        </Dialog>
    );
}