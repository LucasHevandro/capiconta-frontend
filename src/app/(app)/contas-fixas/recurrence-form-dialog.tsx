'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCategories } from '@/hooks/categories/use-categories';
import { useDebts } from '@/hooks/debts/use-debts';
import {
    useCreateRecurrence,
    useDeleteRecurrence,
    useUpdateRecurrence,
} from '@/hooks/recurrences/use-recurrences';
import { formatAmountInput, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type {
    Recurrence,
    RecurrenceInput,
    RecurrenceType,
} from '@/core/domain/recurrence/recurrence.types';
import {
    PayslipItemsEditor,
    defaultDrafts,
    draftToInput,
    draftsError,
    toDraft,
    type ItemDraft,
} from './payslip-items-editor';

const selectClass = cn(inputClass, 'px-2');

function lastDayOfMonth(month: string) {
    const [year, m] = month.split('-').map(Number);
    return String(new Date(Date.UTC(year, m, 0)).getUTCDate()).padStart(2, '0');
}

/** Valores iniciais de uma conta fixa nova (usado pelo onboarding). */
export interface RecurrencePreset {
    type: RecurrenceType;
    description?: string;
    /** Já abre como salário com holerite */
    payslip?: boolean;
    variable?: boolean;
    /** Nome da categoria a pré-selecionar, se existir (ex.: "Moradia") */
    categoryName?: string;
}

interface Props {
    recurrence: Recurrence | null;
    defaultStartMonth: string;
    onClose: () => void;
    preset?: RecurrencePreset;
}

export function RecurrenceFormDialog({ recurrence, defaultStartMonth, onClose, preset }: Props) {
    const isEdit = recurrence !== null;

    const [type, setType] = useState<RecurrenceType>(recurrence?.type ?? preset?.type ?? 'EXPENSE');
    const [description, setDescription] = useState(recurrence?.description ?? preset?.description ?? '');
    const [amount, setAmount] = useState(recurrence ? formatAmountInput(recurrence.amount) : '');
    const [variable, setVariable] = useState(recurrence?.variable ?? preset?.variable ?? false);
    const [dayOfMonth, setDayOfMonth] = useState(String(recurrence?.dayOfMonth ?? ''));
    const [accountId, setAccountId] = useState(recurrence?.account.id ?? '');
    const [categoryId, setCategoryId] = useState(recurrence?.category?.id ?? '');
    const [startMonth, setStartMonth] = useState(recurrence?.startDate.slice(0, 7) ?? defaultStartMonth);
    const [endMonth, setEndMonth] = useState(recurrence?.endDate?.slice(0, 7) ?? '');
    // Salário com holerite: só entrada; o tipo não muda depois de criada
    const [payslip, setPayslip] = useState(recurrence ? recurrence.kind === 'PAYSLIP' : Boolean(preset?.payslip));
    const [drafts, setDrafts] = useState<ItemDraft[]>(
        () => recurrence?.items.map(toDraft) ?? (preset?.payslip ? defaultDrafts('') : []),
    );
    const [taxDependents, setTaxDependents] = useState(recurrence?.taxDependents ?? 0);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const accounts = useAccounts(true);
    const categories = useCategories(type);
    const debts = useDebts();
    // Dívidas que podem ser descontadas neste holerite: as ativas que nenhum outro holerite paga
    const payrollDebts =
        debts.data?.items.filter((d) => d.status === 'ACTIVE' && (!d.payroll || d.payroll.id === recurrence?.id)) ?? [];

    const create = useCreateRecurrence();
    const update = useUpdateRecurrence();
    const remove = useDeleteRecurrence();
    const busy = create.isPending || update.isPending || remove.isPending;
    const mutationError = create.error ?? update.error ?? remove.error;

    const accountOptions = accounts.data?.filter((a) => !a.archived || a.id === recurrence?.account.id) ?? [];
    const effectiveAccountId = accountId || accountOptions[0]?.id || '';

    const categoryOptions = [...(categories.data ?? [])];
    // Categoria sugerida (onboarding): vale enquanto a pessoa não escolher outra
    const presetCategoryId =
        preset?.categoryName && preset.type === type
            ? (categoryOptions.find((c) => !c.archived && c.name.toLowerCase() === preset.categoryName!.toLowerCase())?.id ?? '')
            : '';
    const effectiveCategoryId = categoryId || presetCategoryId;
    if (recurrence?.category && recurrence.type === type && !categoryOptions.some((c) => c.id === recurrence.category!.id)) {
        categoryOptions.unshift({ ...recurrence.category, kind: type, icon: null, archived: true, createdAt: '', transactionCount: 0 });
    }

    function changeType(next: RecurrenceType) {
        if (next !== type) setCategoryId('');
        if (next === 'EXPENSE') setPayslip(false);
        setType(next);
    }

    function togglePayslip(on: boolean) {
        setPayslip(on);
        if (on && drafts.length === 0) setDrafts(defaultDrafts(amount));
    }

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const value = parseBRL(amount);
        const day = Number(dayOfMonth);

        if (!description.trim()) return setFormError('Informe uma descrição.');
        if (!payslip && (value === null || value <= 0)) return setFormError('Informe um valor maior que zero.');
        if (!Number.isInteger(day) || day < 1 || day > 31) {
            return setFormError(payslip ? 'O dia do pagamento vai de 1 a 31.' : 'O dia do vencimento vai de 1 a 31.');
        }
        const itemsError = payslip ? draftsError(drafts, taxDependents) : null;
        if (itemsError) return setFormError(itemsError);
        if (!effectiveAccountId) return setFormError('Escolha a conta.');
        if (!effectiveCategoryId) return setFormError('Escolha uma categoria.');
        if (endMonth && endMonth < startMonth) return setFormError('O mês final precisa ser depois do inicial.');
        setFormError(null);

        const input: RecurrenceInput = {
            type,
            description: description.trim(),
            ...(payslip
                ? { kind: 'PAYSLIP' as const, items: drafts.map(draftToInput), taxDependents }
                : { amount: value ?? undefined, variable }),
            dayOfMonth: day,
            startDate: `${startMonth}-01`,
            endDate: endMonth ? `${endMonth}-${lastDayOfMonth(endMonth)}` : null,
            accountId: effectiveAccountId,
            categoryId: effectiveCategoryId,
        };

        if (isEdit) update.mutate({ id: recurrence.id, input }, { onSuccess: onClose });
        else create.mutate(input, { onSuccess: onClose });
    }

    return (
        <Dialog open title={isEdit ? 'Editar conta fixa' : 'Nova conta fixa'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    <div role="group" aria-label="Tipo" className="grid grid-cols-2 gap-1.5">
                        {(['EXPENSE', 'INCOME'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                aria-pressed={type === t}
                                onClick={() => changeType(t)}
                                className={cn(
                                    'h-11 rounded-[10px] text-sm',
                                    type === t
                                        ? t === 'EXPENSE'
                                            ? 'border-2 border-expense bg-danger-bg font-semibold text-expense-ink'
                                            : 'border-2 border-income bg-info-bg font-semibold text-info-ink'
                                        : 'border border-field bg-surface',
                                )}
                            >
                                {t === 'EXPENSE' ? 'Saída' : 'Entrada'}
                            </button>
                        ))}
                    </div>

                    {type === 'INCOME' && (!isEdit || payslip) && (
                        <label
                            className={cn(
                                'flex min-h-11 items-start gap-2.5 rounded-xl p-3 text-[15px]',
                                payslip ? 'border-2 border-brand-strong bg-brand-soft' : 'border border-field',
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={payslip}
                                disabled={isEdit}
                                onChange={(e) => togglePayslip(e.target.checked)}
                                className="mt-1 size-5 accent-brand"
                            />
                            <span>
                                <span className="font-semibold">Salário com holerite</span>
                                <span className="block text-[13px] text-muted">
                                    {isEdit
                                        ? 'Proventos e descontos. Entra na conta só o líquido.'
                                        : 'Informe o bruto e os descontos. Entra na conta só o líquido, e a previsão usa o líquido esperado.'}
                                </span>
                            </span>
                        </label>
                    )}

                    <label className={labelClass}>
                        Descrição
                        <input
                            data-autofocus
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={type === 'INCOME' ? 'Ex.: Salário' : 'Ex.: Aluguel'}
                            maxLength={120}
                            className={inputClass}
                        />
                    </label>

                    <div className={cn('grid gap-2.5', !payslip && 'grid-cols-2')}>
                        {!payslip && (
                            <label className={labelClass}>
                                Valor por mês
                                <input
                                    inputMode="decimal"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    onBlur={() => {
                                        const value = parseBRL(amount);
                                        if (value !== null) setAmount(formatAmountInput(value));
                                    }}
                                    placeholder="0,00"
                                    className={inputClass}
                                />
                            </label>
                        )}
                        <label className={labelClass}>
                            {payslip ? 'Dia do pagamento' : 'Dia do vencimento'}
                            <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={31}
                                value={dayOfMonth}
                                onChange={(e) => setDayOfMonth(e.target.value)}
                                placeholder="Ex.: 10"
                                className={inputClass}
                            />
                        </label>
                    </div>

                    {!payslip && (
                        <label className="flex min-h-11 items-start gap-2.5 text-[15px]">
                            <input
                                type="checkbox"
                                checked={variable}
                                onChange={(e) => setVariable(e.target.checked)}
                                className="mt-1 size-5 accent-brand"
                            />
                            <span>
                                O valor varia todo mês
                                <span className="block text-[13px] text-muted">
                                    Como energia e água: ao pagar, você informa o valor real, e a previsão usa a média dos últimos 3.
                                </span>
                            </span>
                        </label>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Categoria
                            <select value={effectiveCategoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectClass}>
                                <option value="">Escolha…</option>
                                {categoryOptions.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                        {c.archived ? ' (arquivada)' : ''}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className={labelClass}>
                            {type === 'INCOME' ? 'Recebe em' : 'Paga com'}
                            <select value={effectiveAccountId} onChange={(e) => setAccountId(e.target.value)} className={selectClass}>
                                {accountOptions.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                        {a.archived ? ' (arquivada)' : ''}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Começa em
                            <input type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            <span>Termina em <span className="font-normal text-muted">(opcional)</span></span>
                            <input type="month" value={endMonth} onChange={(e) => setEndMonth(e.target.value)} className={inputClass} />
                        </label>
                    </div>

                    {payslip && (
                        <PayslipItemsEditor
                            drafts={drafts}
                            onChange={setDrafts}
                            debts={payrollDebts}
                            dependents={taxDependents}
                            onDependentsChange={setTaxDependents}
                        />
                    )}

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {busy ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Criar conta fixa'}
                    </button>

                    {isEdit && (
                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => update.mutate({ id: recurrence.id, input: { active: !recurrence.active } }, { onSuccess: onClose })}
                                className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                            >
                                {recurrence.active ? 'Encerrar conta fixa' : 'Reativar conta fixa'}
                            </button>

                            {confirmDelete ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                    <span className="flex-1">
                                        Excluir? Os lançamentos já pagos continuam em Lançamentos. Para só parar de cobrar, use Encerrar.
                                    </span>
                                    <button type="button" onClick={() => setConfirmDelete(false)} className="h-10 rounded-lg px-3 hover:bg-surface/60">
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => remove.mutate(recurrence.id, { onSuccess: onClose })}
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
                                    Excluir conta fixa
                                </button>
                            )}
                        </div>
                    )}
                </fieldset>
            </form>
        </Dialog>
    );
}