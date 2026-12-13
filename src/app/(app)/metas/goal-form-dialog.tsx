'use client';

import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import {
    useCreateGoal,
    useDeleteGoal,
    useEmergencySuggestion,
    useUpdateGoal,
} from '@/hooks/goals/use-goals';
import { formatAmountInput, formatBRL, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import { isCardAccount } from '@/core/domain/account/account.types';
import type { Goal, GoalInput } from '@/core/domain/goal/goal.types';

const COLORS = ['#0f5c46', '#1d5fd1', '#7b3fc4', '#c2410c', '#b91c1c', '#b08900', '#0e7490', '#5b6762'];

interface Props {
    /** null = nova meta */
    goal: Goal | null;
    /** 'emergency' = já vem com nome e a sugestão de 6 meses de gastos */
    preset?: 'emergency';
    /** Valor inicial do alvo numa meta nova (o onboarding sugere 3 meses das contas fixas) */
    initialTarget?: number;
    /** Prazo inicial numa meta nova (AAAA-MM-DD), vindo do simulador */
    initialDate?: string | null;
    onClose: () => void;
}

export function GoalFormDialog({ goal, preset, initialTarget, initialDate, onClose }: Props) {
    const isEdit = goal !== null;
    const [name, setName] = useState(goal?.name ?? (preset === 'emergency' ? 'Reserva de emergência' : ''));
    const [target, setTarget] = useState(
        goal ? formatAmountInput(goal.targetAmount) : initialTarget ? formatAmountInput(initialTarget) : '',
    );
    const [targetDate, setTargetDate] = useState(goal?.targetDate ?? initialDate ?? '');
    const [accountId, setAccountId] = useState(goal?.account?.id ?? '');
    const [color, setColor] = useState(goal?.color ?? COLORS[0]);
    const [notes, setNotes] = useState(goal?.notes ?? '');
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const accounts = useAccounts(true);
    const isEmergency = /reserva|emerg/i.test(name);
    const emergency = useEmergencySuggestion(isEmergency && !isEdit);
    const create = useCreateGoal();
    const update = useUpdateGoal();
    const remove = useDeleteGoal();
    const busy = create.isPending || update.isPending || remove.isPending;
    const mutationError = create.error ?? update.error ?? remove.error;

    // Contas de dinheiro ativas + a que a meta já usa
    const accountOptions =
        accounts.data?.filter((a) => !isCardAccount(a) && (!a.archived || a.id === goal?.account?.id)) ?? [];
    const suggestion =
        emergency.data && emergency.data.basisMonths > 0 && Number(emergency.data.suggested) > 0 ? emergency.data : null;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const value = parseBRL(target);
        if (!name.trim()) return setFormError('Dê um nome para a meta.');
        if (value === null || value <= 0) return setFormError('Informe quanto quer juntar.');
        setFormError(null);

        const input: GoalInput = {
            name: name.trim(),
            targetAmount: value,
            targetDate: targetDate || null,
            accountId: accountId || null,
            color,
            notes: notes.trim() || null,
        };
        if (isEdit) update.mutate({ id: goal.id, input }, { onSuccess: onClose });
        else create.mutate(input, { onSuccess: onClose });
    }

    const setStatus = (status: Goal['status']) =>
        update.mutate({ id: goal!.id, input: { status } }, { onSuccess: onClose });

    return (
        <Dialog open title={isEdit ? 'Editar meta' : 'Nova meta'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    <label className={labelClass}>
                        Nome
                        <input
                            data-autofocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex.: Reserva de emergência, Viagem, Entrada do apê"
                            maxLength={60}
                            className={inputClass}
                        />
                    </label>

                    <label className={labelClass}>
                        Quanto quer juntar
                        <input
                            inputMode="decimal"
                            value={target}
                            onChange={(e) => setTarget(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(target);
                                if (value !== null) setTarget(formatAmountInput(value));
                            }}
                            placeholder="0,00"
                            className={cn(inputClass, 'h-14 font-display text-[26px]')}
                        />
                    </label>

                    {suggestion && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand-strong">
                            <span>
                                6 meses dos seus gastos ({formatBRL(suggestion.monthlyAverage)}/mês):{' '}
                                <b className="font-semibold">{formatBRL(suggestion.suggested)}</b>
                            </span>
                            <button
                                type="button"
                                onClick={() => setTarget(formatAmountInput(suggestion.suggested))}
                                className="h-9 rounded-lg px-2.5 font-medium hover:bg-surface/70"
                            >
                                Usar
                            </button>
                        </div>
                    )}
                    {isEmergency && !isEdit && emergency.data && !suggestion && (
                        <p className="-mt-1.5 text-[13px] text-muted">
                            Uma reserva costuma cobrir 6 meses de gastos. Quando houver um mês completo de lançamentos, o app
                            sugere o valor.
                        </p>
                    )}

                    <label className={labelClass}>
                        <span>Até quando <span className="font-normal text-muted">(opcional)</span></span>
                        <input
                            type="date"
                            value={targetDate}
                            onChange={(e) => setTargetDate(e.target.value)}
                            className={inputClass}
                        />
                    </label>

                    <label className={labelClass}>
                        Onde o dinheiro fica guardado
                        <select
                            value={accountId}
                            onChange={(e) => setAccountId(e.target.value)}
                            className={cn(inputClass, 'px-2')}
                        >
                            <option value="">Em nenhuma conta do app (só registro)</option>
                            {accountOptions.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.name}
                                    {a.archived ? ' (arquivada)' : ''}
                                </option>
                            ))}
                        </select>
                        <span className="text-[13px] font-normal text-muted">
                            {accountId
                                ? 'Guardar vira uma transferência para esta conta, e retirar, uma transferência de volta.'
                                : 'Os aportes ficam só anotados na meta e não mexem nos saldos.'}
                        </span>
                    </label>

                    <div className={labelClass}>
                        <span id="goal-color-label">Cor</span>
                        <div role="radiogroup" aria-labelledby="goal-color-label" className="flex flex-wrap gap-2">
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

                    <label className={labelClass}>
                        <span>Observação <span className="font-normal text-muted">(opcional)</span></span>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={2}
                            maxLength={500}
                            className="w-full rounded-[10px] border border-field bg-surface px-3.5 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        />
                    </label>

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {busy ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Criar meta'}
                    </button>

                    {isEdit && (
                        <div className="flex flex-col gap-2">
                            {goal.status === 'ACTIVE' && (
                                <button
                                    type="button"
                                    onClick={() => setStatus('COMPLETED')}
                                    className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                                >
                                    Marcar como concluída
                                </button>
                            )}
                            {goal.status !== 'ACTIVE' && (
                                <button
                                    type="button"
                                    onClick={() => setStatus('ACTIVE')}
                                    className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                                >
                                    Reabrir meta
                                </button>
                            )}
                            {goal.status !== 'ARCHIVED' && (
                                <button
                                    type="button"
                                    onClick={() => setStatus('ARCHIVED')}
                                    className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                                >
                                    Arquivar meta
                                </button>
                            )}

                            {confirmDelete ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                    <span className="flex-1">
                                        Excluir a meta? Se algum aporte mexeu nas contas, arquive em vez de excluir.
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(false)}
                                        className="h-10 rounded-lg px-3 hover:bg-surface/60"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => remove.mutate(goal.id, { onSuccess: onClose })}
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
                                    Excluir meta
                                </button>
                            )}
                        </div>
                    )}
                </fieldset>
            </form>
        </Dialog>
    );
}