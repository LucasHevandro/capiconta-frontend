'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useRenegotiateDebt } from '@/hooks/debts/use-debts';
import { formatAmountInput, formatBRL, parseBRL, todayISO } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { DebtDetail, RenegotiateInput } from '@/core/domain/debt/debt.types';

interface Props {
    debt: DebtDetail;
    onClose: () => void;
    onCreated: (id: string) => void;
}

export function DebtRenegotiateDialog({ debt, onClose, onCreated }: Props) {
    const accounts = useAccounts();
    const renegotiate = useRenegotiateDebt();

    const [name, setName] = useState(`${debt.name} (acordo)`);
    const [downPayment, setDownPayment] = useState('');
    const [installment, setInstallment] = useState('');
    const [count, setCount] = useState('');
    const [rate, setRate] = useState('');
    const [dueDay, setDueDay] = useState(String(debt.dueDay));
    const [firstDueDate, setFirstDueDate] = useState('');
    const [accountId, setAccountId] = useState(debt.account?.id ?? '');
    const [formError, setFormError] = useState<string | null>(null);

    const effectiveAccountId = accountId || accounts.data?.[0]?.id || '';

    const down = downPayment.trim() ? parseBRL(downPayment) : 0;
    const parcel = parseBRL(installment);
    const n = Number(count);
    const valid = down !== null && parcel !== null && parcel > 0 && Number.isInteger(n) && n > 0;
    const agreementTotal = valid ? down + parcel * n : null;
    const difference = agreementTotal !== null ? agreementTotal - Number(debt.currentBalance) : null;

    const blurMoney = (value: string, set: (v: string) => void) => () => {
        const parsed = parseBRL(value);
        if (parsed !== null) set(formatAmountInput(parsed));
    };

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const ratePercent = rate.trim() ? parseBRL(rate) : 0;
        const day = Number(dueDay);

        if (!name.trim()) return setFormError('Informe o nome do acordo.');
        if (down === null || down < 0) return setFormError('Entrada inválida.');
        if (parcel === null || parcel <= 0) return setFormError('Informe o valor da parcela do acordo.');
        if (!Number.isInteger(n) || n < 1) return setFormError('Informe o número de parcelas.');
        if (ratePercent === null || ratePercent < 0 || ratePercent > 100) return setFormError('Juros entre 0 e 100% ao mês.');
        if (!Number.isInteger(day) || day < 1 || day > 31) return setFormError('O dia do vencimento vai de 1 a 31.');
        if (down > 0 && !effectiveAccountId) return setFormError('Escolha a conta da entrada.');
        setFormError(null);

        const total = down + parcel * n;
        const input: RenegotiateInput = {
            name: name.trim(),
            currentBalance: Math.round(total * 100) / 100,
            originalAmount: Math.round(total * 100) / 100,
            monthlyRate: ratePercent,
            installmentAmount: parcel,
            totalInstallments: n,
            remainingInstallments: n,
            dueDay: day,
            firstDueDate: firstDueDate || null,
            accountId: effectiveAccountId || null,
            ...(down > 0 && {
                downPayment: { amount: down, date: todayISO(), accountId: effectiveAccountId },
            }),
        };

        renegotiate.mutate({ id: debt.id, input }, { onSuccess: (created) => onCreated(created.id) });
    }

    return (
        <Dialog open title="Renegociar dívida" onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={renegotiate.isPending} className="flex flex-col gap-3.5">
                    <p className="text-sm text-muted">
                        A dívida atual ({formatBRL(debt.currentBalance)}) fica como “renegociada”, com o histórico guardado. O acordo vira
                        uma dívida nova.
                    </p>

                    <label className={labelClass}>
                        Nome do acordo
                        <input data-autofocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputClass} />
                    </label>

                    <div className="grid grid-cols-3 gap-2.5">
                        <label className={labelClass}>
                            Entrada
                            <input inputMode="decimal" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} onBlur={blurMoney(downPayment, setDownPayment)} placeholder="0,00" className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Parcelas
                            <input type="number" inputMode="numeric" min={1} value={count} onChange={(e) => setCount(e.target.value)} placeholder="Ex.: 10" className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            de
                            <input inputMode="decimal" value={installment} onChange={(e) => setInstallment(e.target.value)} onBlur={blurMoney(installment, setInstallment)} placeholder="0,00" className={inputClass} />
                        </label>
                    </div>

                    {agreementTotal !== null && difference !== null && (
                        <p className="rounded-xl bg-ground px-3.5 py-3 text-sm">
                            O acordo custa <b className="font-semibold">{formatBRL(agreementTotal)}</b> no total
                            {down! > 0 && ` (${formatBRL(down!)} de entrada + ${n}× ${formatBRL(parcel!)})`}.{' '}
                            {difference > 0 ? (
                                <>
                                    São <b className="font-semibold text-expense">{formatBRL(difference)} a mais</b> que o saldo atual: é o custo dos
                                    juros do acordo.
                                </>
                            ) : (
                                <>
                                    São <b className="font-semibold text-brand">{formatBRL(Math.abs(difference))} a menos</b> que o saldo atual.
                                </>
                            )}
                        </p>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Juros do acordo (% a.m.)
                            <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="Se souber, ex.: 2,5" className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Dia do vencimento
                            <input type="number" inputMode="numeric" min={1} max={31} value={dueDay} onChange={(e) => setDueDay(e.target.value)} className={inputClass} />
                        </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            <span>1ª parcela em <span className="font-normal text-muted">(opcional)</span></span>
                            <input type="date" value={firstDueDate} onChange={(e) => setFirstDueDate(e.target.value)} className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Paga com
                            <select value={effectiveAccountId} onChange={(e) => setAccountId(e.target.value)} className={cn(inputClass, 'px-2')}>
                                {accounts.data?.map((a) => (
                                    <option key={a.id} value={a.id}>{a.name}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    {down! > 0 && (
                        <p className="-mt-1 text-[13px] text-muted">A entrada é registrada hoje como o primeiro pagamento do acordo.</p>
                    )}

                    {(formError || renegotiate.error) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(renegotiate.error, 'Não foi possível renegociar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {renegotiate.isPending ? 'Renegociando…' : 'Confirmar acordo'}
                    </button>
                </fieldset>
            </form>
        </Dialog>
    );
}