'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { AccountOptions, pickAccount } from '@/components/account-options';
import { isCardAccount } from '@/core/domain/account/account.types';
import { usePayRecurrence, useUnpayRecurrence } from '@/hooks/recurrences/use-recurrences';
import { formatAmountInput, formatBRL, formatDayMonth, monthName, parseBRL, todayISO } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { Recurrence } from '@/core/domain/recurrence/recurrence.types';
import { useSubmitOnce } from '@/hooks/use-submit-once';


interface Props {
    recurrence: Recurrence;
    month: string;
    onClose: () => void;
}

export function RecurrencePayDialog({ recurrence, month, onClose }: Props) {
    const transaction = recurrence.occurrence.transaction;
    const isIncome = recurrence.type === 'INCOME';
    const verb = isIncome ? 'recebido' : 'pago';

    const today = todayISO();
    const [amount, setAmount] = useState(formatAmountInput(recurrence.expectedAmount));
    const [date, setDate] = useState(today.startsWith(month) ? today : recurrence.occurrence.dueDate);
    const [accountId, setAccountId] = useState(recurrence.account.id);
    const [formError, setFormError] = useState<string | null>(null);

    const accounts = useAccounts();
    const chosen = pickAccount(accounts.data, accountId);
    const pay = usePayRecurrence();
    const unpay = useUnpayRecurrence();
    const submitOnce = useSubmitOnce();
    const error = pay.error ?? unpay.error;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const value = parseBRL(amount);
        if (value === null || value <= 0) return setFormError('Informe um valor maior que zero.');
        setFormError(null);
        submitOnce((release) =>
            pay.mutate(
                { id: recurrence.id, input: { month, amount: value, date, accountId: chosen?.id } },
                { onSuccess: onClose, onSettled: release },
            ),
        );
    }

    return (
        <Dialog open title={recurrence.description} onClose={onClose}>
            {transaction ? (
                <div className="flex flex-col gap-4">
                    <p className="rounded-xl bg-success-bg-strong px-3.5 py-3 text-[15px] text-brand">
                        {verb[0].toUpperCase() + verb.slice(1)} em {formatDayMonth(transaction.date)}:{' '}
                        <b className="font-semibold">{formatBRL(transaction.amount)}</b>
                    </p>
                    <p className="text-sm text-muted">
                        Desmarcar apaga o lançamento de {monthName(month)} e devolve o valor ao saldo da conta.
                    </p>
                    {error && <p role="alert" className={errorAlertClass}>{getErrorMessage(error, 'Não foi possível desmarcar')}</p>}
                    <button
                        type="button"
                        disabled={unpay.isPending}
                        onClick={() => unpay.mutate({ id: recurrence.id, month }, { onSuccess: onClose })}
                        className="h-11 rounded-xl border border-field font-medium hover:border-expense hover:text-expense disabled:opacity-50"
                    >
                        {unpay.isPending ? 'Desmarcando…' : `Desmarcar como ${verb}`}
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} noValidate>
                    <fieldset disabled={pay.isPending} className="flex flex-col gap-3.5">
                        {recurrence.variable && (
                            <p className="text-sm text-muted">
                                Valor previsto {formatBRL(recurrence.expectedAmount)}. Informe o valor real da fatura deste mês.
                            </p>
                        )}

                        <label className={labelClass}>
                            Valor {verb}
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
                        </label>

                        <div className="grid grid-cols-2 gap-2.5">
                            <label className={labelClass}>
                                Data
                                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                            </label>
                            <label className={labelClass}>
                                {isIncome ? 'Recebido em' : 'Pago com'}
                                <select value={chosen?.id ?? ''} onChange={(e) => setAccountId(e.target.value)} className={cn(inputClass, 'px-2')}>
                                    <AccountOptions accounts={accounts.data ?? []} />
                                </select>
                                {!isIncome && isCardAccount(chosen) && (
                                    <span className="text-[13px] font-normal text-muted">
                                        Vira uma compra no cartão: o dinheiro sai quando você pagar a fatura.
                                    </span>
                                )}
                            </label>
                        </div>

                        {(formError || error) && (
                            <p role="alert" className={errorAlertClass}>
                                {formError ?? getErrorMessage(error, 'Não foi possível salvar')}
                            </p>
                        )}

                        <button type="submit" className={primaryButtonClass}>
                            {pay.isPending ? 'Salvando…' : `Marcar como ${verb}`}
                        </button>
                    </fieldset>
                </form>
            )}
        </Dialog>
    );
}