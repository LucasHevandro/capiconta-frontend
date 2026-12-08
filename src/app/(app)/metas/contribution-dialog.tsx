'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useContribute } from '@/hooks/goals/use-goals';
import { formatAmountInput, formatBRL, parseBRL, todayISO } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import { isCardAccount } from '@/core/domain/account/account.types';
import type { Goal, GoalContributionKind } from '@/core/domain/goal/goal.types';
import { useSubmitOnce } from '@/hooks/use-submit-once';

interface Props {
    goal: Goal;
    initialKind: GoalContributionKind;
    onClose: () => void;
}

export function ContributionDialog({ goal, initialKind, onClose }: Props) {
    const [kind, setKind] = useState<GoalContributionKind>(initialKind);
    const [amount, setAmount] = useState(
        initialKind === 'DEPOSIT' && goal.monthlyNeeded && Number(goal.monthlyNeeded) > 0
            ? formatAmountInput(goal.monthlyNeeded)
            : '',
    );
    const [date, setDate] = useState(todayISO());
    const [accountId, setAccountId] = useState('');
    const [note, setNote] = useState('');
    const [formError, setFormError] = useState<string | null>(null);

    const accounts = useAccounts();
    const contribute = useContribute();
    const submitOnce = useSubmitOnce();

    const isDeposit = kind === 'DEPOSIT';
    const saved = Number(goal.saved);
    // A outra ponta da transferência: qualquer conta de dinheiro menos a da meta
    const options = accounts.data?.filter((a) => !isCardAccount(a) && a.id !== goal.account?.id) ?? [];
    const effectiveAccountId = options.some((a) => a.id === accountId) ? accountId : (options[0]?.id ?? '');

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const value = parseBRL(amount);
        if (value === null || value <= 0) return setFormError('Informe um valor maior que zero.');
        if (!isDeposit && value > saved + 0.005) return setFormError(`Você tem ${formatBRL(saved)} guardado nesta meta.`);
        if (goal.account && !effectiveAccountId) return setFormError('Escolha a conta.');
        setFormError(null);

        submitOnce((release) =>
            contribute.mutate(
                {
                    id: goal.id,
                    input: {
                        kind,
                        amount: value,
                        date,
                        note: note.trim() || null,
                        ...(goal.account && { accountId: effectiveAccountId }),
                    },
                },
                { onSuccess: onClose, onSettled: release },
            ),
        );
    }

    return (
        <Dialog open title={goal.name} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={contribute.isPending} className="flex flex-col gap-3.5">
                    <div role="group" aria-label="Guardar ou retirar" className="grid grid-cols-2 gap-1.5">
                        {(
                            [
                                { value: 'DEPOSIT', label: 'Guardar' },
                                { value: 'WITHDRAW', label: 'Retirar' },
                            ] as const
                        ).map((o) => (
                            <button
                                key={o.value}
                                type="button"
                                aria-pressed={kind === o.value}
                                onClick={() => setKind(o.value)}
                                disabled={o.value === 'WITHDRAW' && saved <= 0}
                                className={cn(
                                    'h-11 rounded-[10px] text-sm disabled:opacity-40',
                                    kind === o.value ? 'border-2 border-brand-strong bg-brand-soft font-semibold' : 'border border-field',
                                )}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>

                    <p className="text-sm text-muted">
                        Guardado: <b className="font-semibold text-ink">{formatBRL(saved)}</b> de {formatBRL(goal.targetAmount)}
                        {isDeposit && goal.monthlyNeeded && Number(goal.monthlyNeeded) > 0 &&
                            ` · para a data, ${formatBRL(goal.monthlyNeeded)}/mês`}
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
                            placeholder="0,00"
                            className={cn(inputClass, 'h-14 font-display text-[26px]')}
                        />
                    </label>

                    <div className={cn('grid gap-2.5', goal.account && 'grid-cols-2')}>
                        <label className={labelClass}>
                            Data
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                        </label>
                        {goal.account && (
                            <label className={labelClass}>
                                {isDeposit ? 'Sai de' : 'Volta para'}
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
                        )}
                    </div>

                    <p className="text-[13px] text-muted">
                        {goal.account
                            ? isDeposit
                                ? `Vira uma transferência para a ${goal.account.name}. Não conta como gasto.`
                                : `Vira uma transferência da ${goal.account.name} de volta para a conta escolhida.`
                            : 'Fica só anotado na meta: não mexe no saldo das contas.'}
                    </p>

                    <label className={labelClass}>
                        <span>Observação <span className="font-normal text-muted">(opcional)</span></span>
                        <input
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            maxLength={200}
                            placeholder={isDeposit ? 'Ex.: parte do 13º' : 'Ex.: conserto do carro'}
                            className={inputClass}
                        />
                    </label>

                    {(formError || contribute.error) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(contribute.error, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {contribute.isPending ? 'Salvando…' : isDeposit ? 'Guardar' : 'Retirar'}
                    </button>
                </fieldset>
            </form>
        </Dialog>
    );
}