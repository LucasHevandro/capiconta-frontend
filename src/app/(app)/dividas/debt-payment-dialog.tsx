'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, PartyPopper } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { AccountOptions, pickAccount } from '@/components/account-options';
import { isCardAccount } from '@/core/domain/account/account.types';
import { usePayDebt, usePaymentPreview } from '@/hooks/debts/use-debts';
import { useSubmitOnce } from '@/hooks/use-submit-once';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatAmountInput, formatBRL, parseBRL, todayISO } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { DebtDetail, DebtPaymentKind } from '@/core/domain/debt/debt.types';

const KINDS: { value: DebtPaymentKind; label: string; hint: string }[] = [
    { value: 'REGULAR', label: 'Parcela', hint: 'Parte vai para os juros do mês, o resto abate o saldo.' },
    { value: 'EXTRA', label: 'Extra', hint: 'Valor além da parcela: abate direto do saldo e encurta a dívida.' },
    { value: 'PAYOFF', label: 'Quitação', hint: 'Paga tudo de uma vez. Peça ao credor o valor com desconto dos juros futuros (direito previsto no Código de Defesa do Consumidor, art. 52 §2º).' },
];

export function DebtPaymentDialog({ debt, onClose }: { debt: DebtDetail; onClose: () => void }) {
    const defaultAmount = (kind: DebtPaymentKind) =>
        kind === 'REGULAR' && debt.nextDue
            ? formatAmountInput(debt.nextDue.amount)
            : kind === 'PAYOFF'
                ? formatAmountInput(debt.currentBalance)
                : '';

    const accounts = useAccounts();
    const [kind, setKind] = useState<DebtPaymentKind>('REGULAR');
    const [amount, setAmount] = useState(defaultAmount('REGULAR'));
    const [overrideInterest, setOverrideInterest] = useState(false);
    const [interest, setInterest] = useState('');
    const [date, setDate] = useState(todayISO());
    const [accountId, setAccountId] = useState(debt.account?.id ?? '');
    const [formError, setFormError] = useState<string | null>(null);

    const pay = usePayDebt();
    const submitOnce = useSubmitOnce();
    const chosen = pickAccount(accounts.data, accountId);
    const effectiveAccountId = chosen?.id ?? '';

    const amountValue = parseBRL(amount);
    const interestValue = overrideInterest ? parseBRL(interest) : null;
    const previewKey = useDebouncedValue(
        JSON.stringify({
            kind,
            amount: amountValue !== null && amountValue > 0 ? amountValue : undefined,
            interest: kind !== 'PAYOFF' && interestValue !== null && interestValue >= 0 ? interestValue : undefined,
        }),
    );
    const previewParams = useMemo(
        () => JSON.parse(previewKey) as { kind: DebtPaymentKind; amount?: number; interest?: number },
        [previewKey],
    );
    const preview = usePaymentPreview(
        debt.id,
        previewParams,
        previewParams.amount !== undefined || kind !== 'EXTRA',
    );

    function changeKind(next: DebtPaymentKind) {
        setKind(next);
        setAmount(defaultAmount(next));
        setOverrideInterest(false);
        setInterest('');
        setFormError(null);
    }

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (amountValue === null || amountValue <= 0) return setFormError('Informe o valor pago.');
        if (overrideInterest && (interestValue === null || interestValue < 0)) return setFormError('Juros inválidos.');
        if (!effectiveAccountId) return setFormError('Escolha a conta usada no pagamento.');
        setFormError(null);

        submitOnce((release) =>
            pay.mutate(
                {
                    id: debt.id,
                    input: {
                        kind,
                        amount: amountValue,
                        ...(overrideInterest && interestValue !== null && kind !== 'PAYOFF' && { interest: interestValue }),
                        date,
                        accountId: effectiveAccountId,
                    },
                },
                { onSuccess: onClose, onSettled: release },
            ),
        );
    }

    const p = preview.data;
    const blurMoney = (value: string, set: (v: string) => void) => () => {
        const parsed = parseBRL(value);
        if (parsed !== null) set(formatAmountInput(parsed));
    };

    return (
        <Dialog open title={`Pagamento · ${debt.name}`} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={pay.isPending} className="flex flex-col gap-3.5">
                    <div role="group" aria-label="Tipo de pagamento" className="grid grid-cols-3 gap-1.5">
                        {KINDS.map((k) => (
                            <button
                                key={k.value}
                                type="button"
                                aria-pressed={kind === k.value}
                                onClick={() => changeKind(k.value)}
                                className={cn(
                                    'h-11 rounded-[10px] text-sm',
                                    kind === k.value ? 'border-2 border-brand-strong bg-brand-soft font-semibold text-brand-strong' : 'border border-field bg-surface',
                                )}
                            >
                                {k.label}
                            </button>
                        ))}
                    </div>
                    <p className="-mt-1 text-[13px] text-muted">{KINDS.find((k) => k.value === kind)!.hint}</p>

                    <label className={labelClass}>
                        {kind === 'PAYOFF' ? 'Valor pago para quitar' : 'Valor pago'}
                        <input
                            data-autofocus
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            onBlur={blurMoney(amount, setAmount)}
                            placeholder="0,00"
                            className={cn(inputClass, 'h-14 font-display text-[26px]')}
                        />
                    </label>

                    {kind !== 'PAYOFF' && (
                        <div className="flex flex-col gap-2">
                            <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
                                <input
                                    type="checkbox"
                                    checked={overrideInterest}
                                    onChange={(e) => {
                                        setOverrideInterest(e.target.checked);
                                        if (e.target.checked && p) setInterest(formatAmountInput(p.interest));
                                    }}
                                    className="size-5 accent-brand"
                                />
                                Corrigir os juros pelo extrato do banco
                            </label>
                            {overrideInterest && (
                                <label className={labelClass}>
                                    Juros cobrados
                                    <input inputMode="decimal" value={interest} onChange={(e) => setInterest(e.target.value)} onBlur={blurMoney(interest, setInterest)} placeholder="0,00" className={inputClass} />
                                </label>
                            )}
                        </div>
                    )}

                    {/* Prévia */}
                    <div className="rounded-xl bg-ground p-3.5 text-sm" aria-live="polite">
                        {preview.isError ? (
                            <p className="text-danger-ink">{getErrorMessage(preview.error, 'Não foi possível calcular')}</p>
                        ) : !p ? (
                            <p className="text-muted">{kind === 'EXTRA' ? 'Informe o valor para ver a prévia.' : 'Calculando…'}</p>
                        ) : (
                            <>
                                <dl className={cn('grid grid-cols-3 gap-2 tabular-nums', preview.isFetching && 'opacity-60')}>
                                    <div>
                                        <dt className="text-muted">{Number(p.interest) < 0 ? 'Desconto' : 'Juros'}</dt>
                                        <dd className="font-semibold text-expense">{formatBRL(Math.abs(Number(p.interest)))}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted">Abate</dt>
                                        <dd className={cn('font-semibold', Number(p.principal) < 0 ? 'text-expense' : 'text-brand')}>{formatBRL(p.principal)}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted">Saldo depois</dt>
                                        <dd className="font-semibold">{formatBRL(p.balanceAfter)}</dd>
                                    </div>
                                </dl>
                                {p.installmentNumber && (
                                    <p className="mt-2 text-muted">
                                        Parcela {p.installmentNumber}
                                        {debt.totalInstallments ? ` de ${debt.totalInstallments}` : ''}
                                    </p>
                                )}
                                {!p.coversInterest && (
                                    <p className="mt-2 flex items-center gap-1.5 font-medium text-expense">
                                        <AlertTriangle className="size-4 shrink-0" aria-hidden />
                                        Não cobre os juros: o saldo sobe {formatBRL(Math.abs(Number(p.principal)))}.
                                    </p>
                                )}
                                {p.paysOff && (
                                    <p className="mt-2 flex items-center gap-1.5 font-medium text-brand">
                                        <PartyPopper className="size-4 shrink-0" aria-hidden />
                                        Esse pagamento quita a dívida.
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Data
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Pago com
                            <select value={effectiveAccountId} onChange={(e) => setAccountId(e.target.value)} className={cn(inputClass, 'px-2')}>
                                <AccountOptions accounts={accounts.data ?? []} />
                            </select>
                            {isCardAccount(chosen) && (
                                <span className="text-[13px] font-normal text-muted">
                                    Vira uma compra no cartão: o dinheiro sai quando você pagar a fatura.
                                </span>
                            )}
                        </label>
                    </div>

                    {(formError || pay.error) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(pay.error, 'Não foi possível registrar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {pay.isPending ? 'Registrando…' : 'Registrar pagamento'}
                    </button>
                    <p className="text-center text-[13px] text-muted">
                        Cria a saída em Lançamentos, na categoria {debt.category?.name ?? 'da dívida'}.
                    </p>
                </fieldset>
            </form>
        </Dialog>
    );
}