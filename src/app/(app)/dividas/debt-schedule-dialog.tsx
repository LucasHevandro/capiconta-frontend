'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { useReplaceInstallments } from '@/hooks/debts/use-debts';
import { formatAmountInput, formatBRL, parseBRL, shiftMonth, todayISO } from '@/lib/format';
import { dayInMonth } from '@/lib/card-invoice';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { DebtDetail } from '@/core/domain/debt/debt.types';

interface Row {
    key: number;
    dueDate: string;
    amount: string;
}

interface Props {
    debt: DebtDetail;
    onClose: () => void;
}

function formatDateBR(date: string) {
    const [y, m, d] = date.split('-');
    return `${d}/${m}/${y}`;
}

/** Mesma data N meses depois, mantendo o dia (31 vira o último dia do mês curto). */
function addMonths(date: string, months: number, day = Number(date.slice(8, 10))) {
    return dayInMonth(shiftMonth(date.slice(0, 7), months), day);
}

/** Próximo vencimento pelo dia da dívida, a partir de hoje. */
function nextDueByDay(dueDay: number) {
    const today = todayISO();
    const thisMonth = dayInMonth(today.slice(0, 7), dueDay);
    return thisMonth >= today ? thisMonth : addMonths(thisMonth, 1, dueDay);
}

export function DebtScheduleDialog({ debt: d, onClose }: Props) {
    const paid = d.installments.filter((i) => i.paid);
    const pending = d.installments.filter((i) => !i.paid);
    // Parcelas pendentes começam depois das pagas (com ou sem cronograma antes)
    const firstNumber = paid.length
        ? Math.max(...paid.map((i) => i.number)) + 1
        : (d.paidInstallments ?? 0) + 1;

    const nextKey = useRef(pending.length + 1);
    const [rows, setRows] = useState<Row[]>(
        pending.map((i, index) => ({ key: index + 1, dueDate: i.dueDate, amount: formatAmountInput(i.amount) })),
    );

    // Gerador: N parcelas iguais a partir de uma data
    const [genCount, setGenCount] = useState(d.remainingInstallments ? String(d.remainingInstallments) : '');
    const [genAmount, setGenAmount] = useState(formatAmountInput(d.installmentAmount));
    const [genFirst, setGenFirst] = useState(pending[0]?.dueDate ?? d.nextDue?.date ?? nextDueByDay(d.dueDay));
    const [showGenerator, setShowGenerator] = useState(pending.length === 0);

    const [formError, setFormError] = useState<string | null>(null);
    const [confirmClear, setConfirmClear] = useState(false);
    const save = useReplaceInstallments();

    const newKey = () => nextKey.current++;

    function generate() {
        const count = Number(genCount);
        const amount = parseBRL(genAmount);
        if (!Number.isInteger(count) || count < 1 || count > 600) return setFormError('Informe de 1 a 600 parcelas.');
        if (amount === null || amount <= 0) return setFormError('Informe o valor da parcela.');
        if (!genFirst) return setFormError('Informe a data da primeira parcela.');
        setFormError(null);
        const day = Number(genFirst.slice(8, 10));
        setRows(
            Array.from({ length: count }, (_, k) => ({
                key: newKey(),
                dueDate: addMonths(genFirst, k, day),
                amount: formatAmountInput(amount),
            })),
        );
        setShowGenerator(false);
    }

    function addRow() {
        const last = rows.at(-1);
        setRows([
            ...rows,
            {
                key: newKey(),
                dueDate: last ? addMonths(last.dueDate, 1) : nextDueByDay(d.dueDay),
                amount: last?.amount ?? formatAmountInput(d.installmentAmount),
            },
        ]);
    }

    const updateRow = (key: number, patch: Partial<Row>) =>
        setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    const removeRow = (key: number) => setRows((current) => current.filter((r) => r.key !== key));

    const parsed = rows.map((r) => ({ ...r, value: parseBRL(r.amount) }));
    const total = parsed.reduce((s, r) => s + (r.value ?? 0), 0);
    const balance = Number(d.currentBalance);
    const difference = total - balance;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (rows.length === 0) return setFormError('Adicione pelo menos uma parcela, ou use “Remover cronograma”.');
        const invalid = parsed.findIndex((r) => !r.dueDate || r.value === null || r.value <= 0);
        if (invalid >= 0) return setFormError(`Confira a data e o valor da ${firstNumber + invalid}ª parcela.`);
        setFormError(null);

        // Numeração pela ordem das datas
        const installments = [...parsed]
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .map((r, index) => ({ number: firstNumber + index, dueDate: r.dueDate, amount: r.value! }));

        save.mutate({ id: d.id, installments }, { onSuccess: onClose });
    }

    return (
        <Dialog open title={d.hasSchedule ? 'Editar cronograma' : 'Montar cronograma'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={save.isPending} className="flex flex-col gap-3.5">
                    <p className="text-sm text-muted">
                        Use quando as parcelas têm valores ou datas diferentes: carência, parcelas que mudam, acordo com
                        datas próprias. Sem cronograma, a dívida usa a parcela fixa de {formatBRL(d.installmentAmount)} todo
                        dia {d.dueDay}.
                    </p>

                    {paid.length > 0 && (
                        <details className="rounded-xl bg-ground px-3.5 py-2.5 text-sm">
                            <summary className="cursor-pointer font-medium">
                                {paid.length} {paid.length === 1 ? 'parcela paga' : 'parcelas pagas'} (não mudam)
                            </summary>
                            <ul className="mt-1.5">
                                {paid.map((i) => (
                                    <li key={i.id} className="flex justify-between gap-3 py-1 tabular-nums text-muted">
                                        <span>
                                            {i.number}ª · {formatDateBR(i.dueDate)}
                                        </span>
                                        <span>{formatBRL(i.amount)} ✓</span>
                                    </li>
                                ))}
                            </ul>
                        </details>
                    )}

                    {showGenerator ? (
                        <div className="flex flex-col gap-2.5 rounded-xl border border-line p-3.5">
                            <p className="text-sm font-medium">Gerar parcelas iguais</p>
                            <div className="grid grid-cols-3 gap-2">
                                <label className={labelClass}>
                                    Quantas
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={600}
                                        value={genCount}
                                        onChange={(e) => setGenCount(e.target.value)}
                                        className={inputClass}
                                    />
                                </label>
                                <label className={labelClass}>
                                    De
                                    <input
                                        inputMode="decimal"
                                        value={genAmount}
                                        onChange={(e) => setGenAmount(e.target.value)}
                                        onBlur={() => {
                                            const v = parseBRL(genAmount);
                                            if (v !== null) setGenAmount(formatAmountInput(v));
                                        }}
                                        className={inputClass}
                                    />
                                </label>
                                <label className={labelClass}>
                                    1ª em
                                    <input
                                        type="date"
                                        value={genFirst}
                                        onChange={(e) => setGenFirst(e.target.value)}
                                        className={cn(inputClass, 'px-2')}
                                    />
                                </label>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={generate}
                                    className="h-11 rounded-xl bg-primary px-4 font-medium text-primary-ink hover:bg-primary-hover"
                                >
                                    {rows.length > 0 ? 'Substituir pela lista gerada' : 'Gerar parcelas'}
                                </button>
                                {rows.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowGenerator(false)}
                                        className="h-11 rounded-xl px-3 font-medium text-muted hover:bg-ground"
                                    >
                                        Cancelar
                                    </button>
                                )}
                            </div>
                            <p className="text-[13px] text-muted">
                                Depois de gerar, dá para mudar a data e o valor de cada parcela.
                            </p>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setShowGenerator(true)}
                            className="self-start text-sm font-medium text-brand hover:underline"
                        >
                            Gerar parcelas iguais
                        </button>
                    )}

                    {rows.length > 0 && (
                        <div>
                            <div className="mb-1 grid grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1fr)_2.75rem] gap-2 text-[13px] text-muted">
                                <span>Nº</span>
                                <span>Vencimento</span>
                                <span>Valor</span>
                                <span />
                            </div>
                            <ul className="flex max-h-[42vh] flex-col gap-1.5 overflow-y-auto pr-0.5">
                                {rows.map((r, index) => (
                                    <li
                                        key={r.key}
                                        className="grid grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1fr)_2.75rem] items-center gap-2"
                                    >
                                        <span className="text-sm text-muted tabular-nums">{firstNumber + index}ª</span>
                                        <input
                                            type="date"
                                            aria-label={`Vencimento da ${firstNumber + index}ª parcela`}
                                            value={r.dueDate}
                                            onChange={(e) => updateRow(r.key, { dueDate: e.target.value })}
                                            className={cn(inputClass, 'h-11 px-2 text-[15px]')}
                                        />
                                        <input
                                            inputMode="decimal"
                                            aria-label={`Valor da ${firstNumber + index}ª parcela`}
                                            value={r.amount}
                                            onChange={(e) => updateRow(r.key, { amount: e.target.value })}
                                            onBlur={() => {
                                                const v = parseBRL(r.amount);
                                                if (v !== null) updateRow(r.key, { amount: formatAmountInput(v) });
                                            }}
                                            className={cn(inputClass, 'h-11 text-[15px]')}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeRow(r.key)}
                                            aria-label={`Remover a ${firstNumber + index}ª parcela`}
                                            className="grid size-11 place-items-center rounded-lg text-muted hover:bg-danger-bg hover:text-expense"
                                        >
                                            <Trash2 className="size-4" aria-hidden />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={addRow}
                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-field font-medium hover:border-brand-strong"
                    >
                        <Plus className="size-4" aria-hidden />
                        Adicionar parcela
                    </button>

                    {rows.length > 0 && (
                        <p className="rounded-xl bg-ground px-3.5 py-3 text-sm">
                            {rows.length} {rows.length === 1 ? 'parcela pendente' : 'parcelas pendentes'} somando{' '}
                            <b className="font-semibold">{formatBRL(total)}</b>. Saldo atual: {formatBRL(balance)}.{' '}
                            {difference > 0.005 && (
                                <span className="text-muted">
                                    A diferença de {formatBRL(difference)} são os juros embutidos nas parcelas.
                                </span>
                            )}
                            {difference < -0.005 && (
                                <span className="font-medium text-expense">
                                    As parcelas somam {formatBRL(-difference)} a menos que o saldo. Confira os valores.
                                </span>
                            )}
                        </p>
                    )}

                    {(formError || save.error) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(save.error, 'Não foi possível salvar o cronograma')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {save.isPending ? 'Salvando…' : 'Salvar cronograma'}
                    </button>

                    {pending.length > 0 &&
                        (confirmClear ? (
                            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                <span className="flex-1">
                                    Remover as parcelas pendentes? A dívida volta a usar a parcela fixa todo dia {d.dueDay}.
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setConfirmClear(false)}
                                    className="h-10 rounded-lg px-3 hover:bg-surface/60"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={() => save.mutate({ id: d.id, installments: [] }, { onSuccess: onClose })}
                                    className="h-10 rounded-lg bg-expense px-3 font-semibold text-white"
                                >
                                    Remover
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setConfirmClear(true)}
                                className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                            >
                                Remover cronograma
                            </button>
                        ))}
                </fieldset>
            </form>
        </Dialog>
    );
}