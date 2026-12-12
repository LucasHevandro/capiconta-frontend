'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { AccountOptions, pickAccount } from '@/components/account-options';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { usePayRecurrence, useUnpayRecurrence } from '@/hooks/recurrences/use-recurrences';
import { useSubmitOnce } from '@/hooks/use-submit-once';
import { formatAmountInput, formatBRL, formatDayMonth, monthName, parseBRL, todayISO } from '@/lib/format';
import { isTaxMode, payslipTotals, receiveValues } from '@/lib/payslip';
import { taxTableFor } from '@/lib/tax';
import { cn, getErrorMessage } from '@/lib/utils';
import { PayslipBreakdown, PayslipTotals as Totals } from '@/components/payslip-breakdown';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { Payslip, Recurrence, RecurrenceItem } from '@/core/domain/recurrence/recurrence.types';

interface Props {
    recurrence: Recurrence;
    month: string;
    onClose: () => void;
}

/** De onde vem o valor sugerido de cada item, em uma linha. */
function itemHint(item: RecurrenceItem, month: string, dependents: number, edited: boolean) {
    const debt = item.debt ? ` · paga ${item.debt.name}` : '';
    if (isTaxMode(item.mode)) {
        if (edited) return 'Corrigido pelo holerite';
        const { table, exact } = taxTableFor(month);
        const year = table.from.slice(0, 4);
        const deps = item.mode === 'IRRF' && dependents > 0 ? ` · ${dependents} dependente${dependents > 1 ? 's' : ''}` : '';
        return `Tabela ${item.mode === 'INSS' ? 'do INSS' : 'do IR'} ${year}${deps}${exact ? '' : ' · estimativa'}`;
    }
    if (item.mode === 'PERCENT') return `${String(item.percent ?? 0).replace('.', ',')}% dos proventos fixos`;
    if (item.mode === 'FIXED') return `Fixo${debt}`;
    const suggested = Number(item.suggested);
    if (item.amount !== null && Math.abs(suggested - Number(item.amount)) < 0.005) {
        return `Varia · estimativa ${formatBRL(suggested)}${debt}`;
    }
    return suggested > 0 ? `Varia · média ${formatBRL(suggested)}${debt}` : `Varia · informe o valor do mês${debt}`;
}

/** Recebe o salário com holerite: confere item por item, e entra na conta só o líquido. */
export function PayslipReceiveDialog({ recurrence, month, onClose }: Props) {
    const transaction = recurrence.occurrence.transaction;
    return (
        <Dialog
            open
            title={`${transaction ? recurrence.description : `Receber ${recurrence.description.toLowerCase()}`} · ${monthName(month)}`}
            onClose={onClose}
        >
            {transaction ? (
                <ReceivedView recurrence={recurrence} month={month} onClose={onClose} />
            ) : (
                <ReceiveForm recurrence={recurrence} month={month} onClose={onClose} />
            )}
        </Dialog>
    );
}

function ReceiveForm({ recurrence, month, onClose }: Props) {
    const items = recurrence.items;
    const today = todayISO();
    const [typed, setTyped] = useState<Record<string, string>>(() =>
        Object.fromEntries(items.map((i) => [i.id, formatAmountInput(i.suggested)])),
    );
    // Percentuais e impostos que a pessoa digitou; os outros acompanham os proventos
    const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());
    const [date, setDate] = useState(today.startsWith(month) ? today : recurrence.occurrence.dueDate);
    const [accountId, setAccountId] = useState(recurrence.account.id);
    const [formError, setFormError] = useState<string | null>(null);

    const accounts = useAccounts();
    const chosen = pickAccount(accounts.data, accountId);
    const pay = usePayRecurrence();
    const submitOnce = useSubmitOnce();

    const parsed = Object.fromEntries(items.map((i) => [i.id, parseBRL(typed[i.id] ?? '')]));
    const tax = { dependents: recurrence.taxDependents, month };
    const values = receiveValues(items, parsed, edited, tax);
    const valueOf = new Map(items.map((item, index) => [item.id, values[index]]));
    const totals = payslipTotals(items.map((item, index) => ({ kind: item.kind, amount: values[index] })));
    const expected = Number(recurrence.expectedAmount);
    const diff = Math.round((totals.net - expected) * 100) / 100;
    const payrollLines = items.filter((i) => i.kind === 'DEDUCTION' && i.debt && (valueOf.get(i.id) ?? 0) > 0);

    const follows = (item: RecurrenceItem) => (item.mode === 'PERCENT' || isTaxMode(item.mode)) && !edited.has(item.id);
    const shown = (item: RecurrenceItem) =>
        follows(item)
            ? formatAmountInput(valueOf.get(item.id) ?? 0)
            : (typed[item.id] ?? '');

    function change(item: RecurrenceItem, text: string) {
        setTyped((current) => ({ ...current, [item.id]: text }));
        if (follows(item)) setEdited(new Set(edited).add(item.id));
    }

    /** Volta a seguir a tabela depois de uma correção. */
    function recalculate(item: RecurrenceItem) {
        const next = new Set(edited);
        next.delete(item.id);
        setEdited(next);
    }

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        for (const item of items) {
            const text = shown(item).trim();
            const value = text ? parseBRL(text) : 0;
            if (value === null || value < 0) return setFormError(`Confira o valor de "${item.name}".`);
        }
        if (totals.net <= 0) return setFormError('Os descontos passam dos proventos: confira os valores.');
        setFormError(null);
        submitOnce((release) =>
            pay.mutate(
                {
                    id: recurrence.id,
                    input: {
                        month,
                        date,
                        accountId: chosen?.id,
                        lines: items.map((item) => ({ itemId: item.id, amount: valueOf.get(item.id) ?? 0 })),
                    },
                },
                { onSuccess: onClose, onSettled: release },
            ),
        );
    }

    if (items.length === 0) {
        return (
            <p className="text-sm text-muted">
                Este holerite não tem itens. Edite a conta fixa para incluir os proventos e descontos.
            </p>
        );
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <fieldset disabled={pay.isPending} className="flex flex-col gap-4">
                <p className="text-sm text-muted">
                    Confira com o holerite. Os fixos já vêm preenchidos; os variáveis trazem a média dos últimos meses
                    {items.some((i) => isTaxMode(i.mode)) && '; INSS e IRRF se recalculam pelos proventos que você digitar'}.
                </p>

                {(['EARNING', 'DEDUCTION'] as const).map((kind) => (
                    <section key={kind} className="flex flex-col gap-2">
                        <h3 className="text-[15px] font-semibold">{kind === 'EARNING' ? 'Proventos' : 'Descontos'}</h3>
                        <ul className="flex flex-col gap-2">
                            {items
                                .filter((i) => i.kind === kind)
                                .map((item, index) => (
                                    <li key={item.id} className="flex items-center gap-3">
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[15px]">{item.name}</span>
                                            <span className="block text-[13px] text-muted">
                                                {itemHint(item, month, recurrence.taxDependents, edited.has(item.id))}
                                                {isTaxMode(item.mode) && edited.has(item.id) && (
                                                    <>
                                                        {' · '}
                                                        <button
                                                            type="button"
                                                            onClick={() => recalculate(item)}
                                                            className="font-medium text-brand underline-offset-2 hover:underline"
                                                        >
                                                            usar a tabela
                                                        </button>
                                                    </>
                                                )}
                                            </span>
                                        </span>
                                        <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted">
                                            {kind === 'DEDUCTION' ? '− R$' : 'R$'}
                                            <input
                                                aria-label={item.name}
                                                inputMode="decimal"
                                                data-autofocus={kind === 'EARNING' && index === 0 ? true : undefined}
                                                value={shown(item)}
                                                onChange={(e) => change(item, e.target.value)}
                                                onBlur={() => {
                                                    const value = parseBRL(shown(item));
                                                    if (value !== null) change(item, formatAmountInput(value));
                                                }}
                                                className={cn(inputClass, 'h-11 w-32 px-3 text-right text-ink tabular-nums')}
                                            />
                                        </span>
                                    </li>
                                ))}
                        </ul>
                    </section>
                ))}

                {payrollLines.map((item) => (
                    <p key={item.id} className="rounded-xl bg-info-bg px-3.5 py-2.5 text-[13px] text-info-ink">
                        <b className="font-semibold">{item.name}:</b> registra {formatBRL(valueOf.get(item.id) ?? 0)} como parcela de{' '}
                        {item.debt!.name}. O saldo devedor cai sem sair dinheiro da conta.
                    </p>
                ))}

                <Totals
                    gross={totals.gross}
                    deductions={totals.deductions}
                    net={totals.net}
                    note={
                        Math.abs(diff) < 0.005
                            ? 'Igual ao líquido esperado.'
                            : `${formatBRL(Math.abs(diff))} ${diff > 0 ? 'acima' : 'abaixo'} do líquido esperado (${formatBRL(expected)}).`
                    }
                />

                <div className="grid grid-cols-2 gap-2.5">
                    <label className={labelClass}>
                        Data
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                    </label>
                    <label className={labelClass}>
                        Recebido em
                        <select value={chosen?.id ?? ''} onChange={(e) => setAccountId(e.target.value)} className={cn(inputClass, 'px-2')}>
                            <AccountOptions accounts={accounts.data ?? []} />
                        </select>
                    </label>
                </div>

                {(formError || pay.error) && (
                    <p role="alert" className={errorAlertClass}>
                        {formError ?? getErrorMessage(pay.error, 'Não foi possível receber')}
                    </p>
                )}

                <div className="flex flex-col gap-1.5">
                    <button type="submit" className={primaryButtonClass}>
                        {pay.isPending ? 'Salvando…' : `Receber ${formatBRL(Math.max(totals.net, 0))}`}
                    </button>
                    <p className="text-center text-xs text-muted">
                        Cria a entrada em Lançamentos com o líquido
                        {recurrence.category ? `, na categoria ${recurrence.category.name}` : ''}.
                    </p>
                </div>
            </fieldset>
        </form>
    );
}

function ReceivedView({ recurrence, month, onClose }: Props) {
    const transaction = recurrence.occurrence.transaction!;
    const payslip: Payslip | null = transaction.payslip;
    const unpay = useUnpayRecurrence();
    const paysDebt = payslip?.lines.some((l) => l.paysDebt) ?? false;

    return (
        <div className="flex flex-col gap-4">
            <p className="rounded-xl bg-success-bg-strong px-3.5 py-3 text-[15px] text-brand">
                Recebido em {formatDayMonth(transaction.date)}: <b className="font-semibold">{formatBRL(transaction.amount)}</b> de líquido
            </p>

            {payslip && <PayslipBreakdown payslip={payslip} />}

            <p className="text-sm text-muted">
                Errou algum valor? Desmarque e receba de novo. Desmarcar apaga o lançamento de {monthName(month)} e devolve o valor
                ao saldo da conta{paysDebt ? '; a parcela do consignado volta para a dívida' : ''}.
            </p>
            {unpay.error && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(unpay.error, 'Não foi possível desmarcar')}
                </p>
            )}
            <button
                type="button"
                disabled={unpay.isPending}
                onClick={() => unpay.mutate({ id: recurrence.id, month }, { onSuccess: onClose })}
                className="h-11 rounded-xl border border-field font-medium hover:border-expense hover:text-expense disabled:opacity-50"
            >
                {unpay.isPending ? 'Desmarcando…' : 'Desmarcar como recebido'}
            </button>
        </div>
    );
}
