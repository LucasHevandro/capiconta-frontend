'use client';

import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCreateCard, useDeleteCard, useUpdateCard } from '@/hooks/cards/use-cards';
import { formatAmountInput, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import { isCardAccount } from '@/core/domain/account/account.types';
import type { Card } from '@/core/domain/card/card.types';

const COLORS = ['#0f5c46', '#1d5fd1', '#7b3fc4', '#c2410c', '#b91c1c', '#b08900', '#12221d', '#5b6762'];

interface Props {
    /** null = novo cartão */
    card: Card | null;
    onClose: () => void;
    onCreated?: (card: Card) => void;
}

function parseDay(value: string) {
    const day = Number(value);
    return Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
}

export function CardFormDialog({ card, onClose, onCreated }: Props) {
    const isEdit = card !== null;
    const [name, setName] = useState(card?.name ?? '');
    const [limit, setLimit] = useState(card ? formatAmountInput(card.creditLimit) : '');
    const [closingDay, setClosingDay] = useState(card ? String(card.closingDay) : '');
    const [dueDay, setDueDay] = useState(card ? String(card.dueDay) : '');
    const [paymentAccountId, setPaymentAccountId] = useState(card?.paymentAccount?.id ?? '');
    const [color, setColor] = useState(card?.color ?? COLORS[0]);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const accounts = useAccounts();
    const create = useCreateCard();
    const update = useUpdateCard();
    const remove = useDeleteCard();
    const busy = create.isPending || update.isPending || remove.isPending;
    const mutationError = create.error ?? update.error ?? remove.error;

    const paymentOptions = accounts.data?.filter((a) => !isCardAccount(a)) ?? [];
    const closing = parseDay(closingDay);
    const due = parseDay(dueDay);

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const creditLimit = limit.trim() ? parseBRL(limit) : 0;

        if (!name.trim()) return setFormError('Informe o nome do cartão.');
        if (creditLimit === null || creditLimit < 0) return setFormError('Limite inválido.');
        if (closing === null) return setFormError('Dia de fechamento deve ser de 1 a 31.');
        if (due === null) return setFormError('Dia de vencimento deve ser de 1 a 31.');
        setFormError(null);

        const input = {
            name: name.trim(),
            creditLimit,
            closingDay: closing,
            dueDay: due,
            paymentAccountId: paymentAccountId || null,
            color,
        };
        if (isEdit) update.mutate({ id: card.id, input }, { onSuccess: onClose });
        else
            create.mutate(input, {
                onSuccess: (created) => {
                    onCreated?.(created);
                    onClose();
                },
            });
    }

    return (
        <Dialog open title={isEdit ? 'Editar cartão' : 'Novo cartão'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    <label className={labelClass}>
                        Nome
                        <input
                            data-autofocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex.: Nubank, Inter, Itaú"
                            maxLength={60}
                            className={inputClass}
                        />
                    </label>

                    <label className={labelClass}>
                        Limite
                        <input
                            inputMode="decimal"
                            value={limit}
                            onChange={(e) => setLimit(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(limit);
                                if (value !== null) setLimit(formatAmountInput(value));
                            }}
                            placeholder="0,00"
                            className={inputClass}
                        />
                    </label>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Fecha no dia
                            <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={31}
                                value={closingDay}
                                onChange={(e) => setClosingDay(e.target.value)}
                                placeholder="Ex.: 3"
                                className={inputClass}
                            />
                        </label>
                        <label className={labelClass}>
                            Vence no dia
                            <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={31}
                                value={dueDay}
                                onChange={(e) => setDueDay(e.target.value)}
                                placeholder="Ex.: 10"
                                className={inputClass}
                            />
                        </label>
                    </div>
                    {closing !== null && due !== null && (
                        <p className="-mt-1.5 text-[13px] text-muted">
                            Compras a partir do dia {closing} já caem na fatura seguinte: dia {closing} é o melhor dia de
                            compra.
                            {due <= closing && ' A fatura vence no mês seguinte ao fechamento.'}
                        </p>
                    )}

                    <label className={labelClass}>
                        Conta que paga a fatura
                        <select
                            value={paymentAccountId}
                            onChange={(e) => setPaymentAccountId(e.target.value)}
                            className={cn(inputClass, 'px-2')}
                        >
                            <option value="">Escolher na hora de pagar</option>
                            {paymentOptions.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <div className={labelClass}>
                        <span id="card-color-label">Cor</span>
                        <div role="radiogroup" aria-labelledby="card-color-label" className="flex flex-wrap gap-2">
                            {COLORS.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    role="radio"
                                    aria-checked={color === c}
                                    aria-label={`Cor ${c}`}
                                    onClick={() => setColor(c)}
                                    className={cn(
                                        'grid size-11 place-items-center rounded-full',
                                        color === c && 'ring-2 ring-brand-strong ring-offset-2 ring-offset-surface',
                                    )}
                                    style={{ background: c }}
                                >
                                    {color === c && <Check className="size-5 text-white" aria-hidden />}
                                </button>
                            ))}
                        </div>
                    </div>

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {busy ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Cadastrar cartão'}
                    </button>

                    {isEdit && (
                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    update.mutate(
                                        { id: card.id, input: { archived: !card.archived } },
                                        { onSuccess: onClose },
                                    )
                                }
                                className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                            >
                                {card.archived ? 'Reativar cartão' : 'Arquivar cartão'}
                            </button>

                            {confirmDelete ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                    <span className="flex-1">Excluir o cartão? Só funciona se ele não tiver compras.</span>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(false)}
                                        className="h-10 rounded-lg px-3 hover:bg-surface/60"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => remove.mutate(card.id, { onSuccess: onClose })}
                                        className="h-10 rounded-lg bg-expense px-3 font-semibold text-white"
                                    >
                                        Excluir
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(true)}
                                    className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                                >
                                    Excluir cartão
                                </button>
                            )}
                        </div>
                    )}
                </fieldset>
            </form>
        </Dialog>
    );
}