'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { AccountOptions, pickAccount } from '@/components/account-options';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { usePayRecurrence, useUnpayRecurrence } from '@/hooks/recurrences/use-recurrences';
import { useSubmitOnce } from '@/hooks/use-submit-once';
import { formatAmountInput, formatBRL, formatDayMonth, monthName, parseBRL, todayISO } from '@/lib/format';
import { payslipTotals, receiveValues } from '@/lib/payslip';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { Payslip, PayslipItemKind, Recurrence, RecurrenceItem } from '@/core/domain/recurrence/recurrence.types';

interface Props {
    recurrence: Recurrence;
    month: string;
    onClose: () => void;
}

/** De onde vem o valor sugerido de cada item, em uma linha. */
function itemHint(item: RecurrenceItem) {
    const debt = item.debt ? ` · paga ${item.debt.name}` : '';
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
    // Percentuais que a pessoa digitou; os outros acompanham os proventos fixos
    const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());
    const [date, setDate] = useState(today.startsWith(month) ? today : recurrence.occurrence.dueDate);
    const [accountId, setAccountId] = useState(recurrence.account.id);
    const [formError, setFormError] = useState<string | null>(null);

    const accounts = useAccounts();
    const chosen = pickAccount(accounts.data, accountId);
    const pay = usePayRecurrence();
    const submitOnce = useSubmitOnce();

    const parsed = Object.fromEntries(items.map((i) => [i.id, parseBRL(typed[i.id] ?? '')]));
    const values = receiveValues(items, parsed, edited);
    const valueOf = new Map(items.map((item, index) => [item.id, values[index]]));
    const totals = payslipTotals(items.map((item, index) => ({ kind: item.kind, amount: values[index] })));
    const expected = Number(recurrence.expectedAmount);
    const diff = Math.round((totals.net - expected) * 100) / 100;
    const payrollLines = items.filter((i) => i.kind === 'DEDUCTION' && i.debt && (valueOf.get(i.id) ?? 0) > 0);

    const shown = (item: RecurrenceItem) =>
        item.mode === 'PERCENT' && !edited.has(item.id)
            ? formatAmountInput(valueOf.get(item.id) ?? 0)
            : (typed[item.id] ?? '');

    function change(item: RecurrenceItem, text: string) {
        setTyped((current) => ({ ...current, [item.id]: text }));
        if (item.mode === 'PERCENT' && !edited.has(item.id)) setEdited(new Set(edited).add(item.id));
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
                    Confira com o holerite. Os fixos já vêm preenchidos; os variáveis trazem a média dos últimos meses.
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
                                            <span className="block text-[13px] text-muted">{itemHint(item)}</span>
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

            {payslip && (
                <>
                    {(['EARNING', 'DEDUCTION'] as const).map((kind) => (
                        <PayslipLines key={kind} kind={kind} lines={payslip.lines.filter((l) => l.kind === kind)} />
                    ))}
                    <Totals gross={payslip.gross} deductions={payslip.deductions} net={payslip.net} />
                </>
            )}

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

function PayslipLines({ kind, lines }: { kind: PayslipItemKind; lines: Payslip['lines'] }) {
    if (lines.length === 0) return null;
    return (
        <section className="flex flex-col gap-1">
            <h3 className="text-[15px] font-semibold">{kind === 'EARNING' ? 'Proventos' : 'Descontos'}</h3>
            <ul className="flex flex-col">
                {lines.map((line) => (
                    <li key={line.id} className="flex justify-between gap-3 border-t border-divider py-2 text-[15px] first:border-t-0">
                        <span>
                            {line.name}
                            {line.paysDebt && <span className="block text-[13px] text-muted">Parcela registrada na dívida</span>}
                        </span>
                        <span className="whitespace-nowrap tabular-nums">
                            {kind === 'DEDUCTION' ? '− ' : ''}
                            {formatBRL(line.amount)}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Totals({
    gross,
    deductions,
    net,
    note,
}: {
    gross: number | string;
    deductions: number | string;
    net: number | string;
    note?: string;
}) {
    return (
        <div className="flex flex-col gap-1.5 rounded-2xl bg-forest p-4 text-sm text-forest-ink">
            <div className="flex justify-between gap-3">
                <span>Bruto</span>
                <span className="tabular-nums">{formatBRL(gross)}</span>
            </div>
            <div className="flex justify-between gap-3">
                <span>Descontos</span>
                <span className="tabular-nums">− {formatBRL(deductions)}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-forest-3 pt-2">
                <span className="text-forest-muted">Líquido</span>
                <span
                    className={cn(
                        'font-display text-2xl font-semibold tabular-nums',
                        Number(net) > 0 ? 'text-lime' : 'text-forest-negative',
                    )}
                >
                    {formatBRL(net)}
                </span>
            </div>
            {note && <p className="text-xs text-forest-muted">{note}</p>}
        </div>
    );
}