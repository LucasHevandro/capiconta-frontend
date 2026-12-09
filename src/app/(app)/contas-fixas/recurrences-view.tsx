'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Check, Plus } from 'lucide-react';
import { MonthSwitcher } from '@/components/ui/month-switcher';
import { usePayRecurrence, useRecurrences } from '@/hooks/recurrences/use-recurrences';
import { currentMonth, formatBRL, isValidMonth, monthName } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import type { Recurrence } from '@/core/domain/recurrence/recurrence.types';
import { RecurrenceFormDialog } from './recurrence-form-dialog';
import { RecurrencePayDialog } from './recurrence-pay-dialog';
import { PayslipReceiveDialog } from './payslip-receive-dialog';

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function RecurrencesView() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const monthParam = searchParams.get('mes');
    const month = isValidMonth(monthParam) ? monthParam : currentMonth();

    const query = useRecurrences(month);
    const pay = usePayRecurrence();
    const [form, setForm] = useState<{ recurrence: Recurrence | null } | null>(null);
    const [payTarget, setPayTarget] = useState<Recurrence | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    function setMonth(next: string) {
        const params = new URLSearchParams(searchParams);
        params.set('mes', next);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }

    function handleStatusClick(r: Recurrence) {
        setActionError(null);
        // Valor variável e holerite pedem os valores reais; pago abre os detalhes para desmarcar
        if (r.occurrence.status === 'PAID' || r.variable || r.kind === 'PAYSLIP') return setPayTarget(r);
        pay.mutate(
            { id: r.id, input: { month } },
            { onError: (e) => setActionError(getErrorMessage(e, 'Não foi possível marcar como pago')) },
        );
    }

    const items = query.data?.items ?? [];
    const current = items
        .filter((r) => r.occurrence.applies)
        .sort((a, b) => a.occurrence.dueDate.localeCompare(b.occurrence.dueDate));
    const notThisMonth = items.filter((r) => r.active && !r.occurrence.applies);
    const ended = items.filter((r) => !r.active);
    const summary = query.data?.summary;

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Contas fixas</h1>
                    <p className="text-sm text-muted sm:text-[15px]">O que se repete todo mês. Marque como pago para criar o lançamento.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <MonthSwitcher month={month} onChange={setMonth} />
                    <button
                        type="button"
                        onClick={() => setForm({ recurrence: null })}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
                    >
                        <Plus className="size-5" aria-hidden />
                        Nova conta fixa
                    </button>
                </div>
            </header>

            {summary && (
                <section aria-label="Resumo" className="grid grid-cols-2 gap-2.5 max-sm:[&>:last-child:nth-child(even)]:col-span-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] sm:gap-3.5">
                    <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-muted sm:text-sm">Entradas fixas</div>
                        <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px] text-income">{formatBRL(summary.income.total)}</div>
                        <div className="text-xs sm:text-[13px] text-muted">{formatBRL(summary.income.received)} recebido</div>
                    </div>
                    <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-muted sm:text-sm">Saídas fixas</div>
                        <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">{formatBRL(summary.expense.total)}</div>
                        <div className="text-xs sm:text-[13px] text-muted">{formatBRL(summary.expense.paid)} pago</div>
                    </div>
                    <div className="col-span-2 rounded-2xl bg-forest px-4 py-3.5 text-white max-sm:order-first sm:col-span-1 sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-forest-muted sm:text-sm">Falta pagar em {monthName(month)}</div>
                        <div className="mt-1 font-display text-[28px] leading-tight font-semibold sm:text-[32px] text-lime">{formatBRL(summary.expense.pending)}</div>
                        <div className="text-xs sm:text-[13px] text-forest-ink">
                            {summary.pendingCount === 0
                                ? 'Tudo em dia'
                                : `${summary.pendingCount} pendente${summary.pendingCount > 1 ? 's' : ''}`}
                            {summary.overdueCount > 0 && ` · ${summary.overdueCount} vencida${summary.overdueCount > 1 ? 's' : ''}`}
                        </div>
                    </div>
                </section>
            )}

            {actionError && <p role="alert" className={errorAlertClass}>{actionError}</p>}
            {query.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(query.error, 'Não foi possível carregar as contas fixas')}
                </p>
            )}

            <section className={cn('rounded-2xl border border-line bg-surface px-[18px] py-1.5', query.isFetching && 'opacity-70')}>
                {query.isLoading ? (
                    <p className="py-8 text-center text-muted">Carregando…</p>
                ) : current.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-center text-muted">
                        Nenhuma conta fixa em {monthName(month)}.
                        <button type="button" onClick={() => setForm({ recurrence: null })} className="font-medium text-brand hover:text-brand-strong">
                            Cadastrar a primeira
                        </button>
                    </div>
                ) : (
                    <ul>
                        {current.map((r) => (
                            <RecurrenceRow
                                key={r.id}
                                recurrence={r}
                                busy={pay.isPending && pay.variables?.id === r.id}
                                onEdit={() => setForm({ recurrence: r })}
                                onStatus={() => handleStatusClick(r)}
                            />
                        ))}
                    </ul>
                )}
            </section>

            {notThisMonth.length > 0 && (
                <CollapsedList title={`Não valem em ${monthName(month)}`} items={notThisMonth} onEdit={(r) => setForm({ recurrence: r })} />
            )}
            {ended.length > 0 && (
                <CollapsedList title="Encerradas" items={ended} onEdit={(r) => setForm({ recurrence: r })} />
            )}

            {form && (
                <RecurrenceFormDialog
                    key={form.recurrence?.id ?? 'new'}
                    recurrence={form.recurrence}
                    defaultStartMonth={month}
                    onClose={() => setForm(null)}
                />
            )}
            {payTarget &&
                (payTarget.kind === 'PAYSLIP' ? (
                    <PayslipReceiveDialog
                        key={payTarget.id}
                        recurrence={payTarget}
                        month={month}
                        onClose={() => setPayTarget(null)}
                    />
                ) : (
                    <RecurrencePayDialog
                        key={payTarget.id}
                        recurrence={payTarget}
                        month={month}
                        onClose={() => setPayTarget(null)}
                    />
                ))}
        </main>
    );
}

function RecurrenceRow({
    recurrence: r,
    busy,
    onEdit,
    onStatus,
}: {
    recurrence: Recurrence;
    busy: boolean;
    onEdit: () => void;
    onStatus: () => void;
}) {
    const { status, dueDate, transaction } = r.occurrence;
    const [, m, d] = dueDate.split('-');
    const isIncome = r.type === 'INCOME';
    const isPayslip = r.kind === 'PAYSLIP';
    const value = transaction ? transaction.amount : r.expectedAmount;
    // Holerite: o bruto do mês recebido, ou o previsto pelos proventos
    const gross = transaction?.payslip
        ? transaction.payslip.gross
        : r.items.filter((i) => i.kind === 'EARNING').reduce((sum, i) => sum + Number(i.suggested), 0);
    const deductionCount = (transaction?.payslip?.lines ?? r.items).filter((i) => i.kind === 'DEDUCTION').length;

    const statusLabel =
        status === 'PAID'
            ? isIncome ? 'Recebido' : 'Pago'
            : status === 'OVERDUE'
                ? `Vencida · ${isIncome ? 'receber' : 'pagar'}`
                : isPayslip ? 'Receber' : isIncome ? 'Marcar recebido' : 'Marcar pago';

    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-divider py-3 first:border-t-0">
            <span className="w-11 text-center leading-tight">
                <span className="block font-display text-lg font-semibold">{d}</span>
                <span className="text-xs text-muted">{MONTH_SHORT[Number(m) - 1]}</span>
            </span>

            <button type="button" onClick={onEdit} className="min-w-[10rem] flex-1 text-left hover:text-brand">
                <span className="flex flex-wrap items-center gap-2 text-[15px]">
                    {r.description}
                    {isPayslip && (
                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">Holerite</span>
                    )}
                </span>
                <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
                    {isPayslip && (
                        <>
                            Bruto {formatBRL(gross)}
                            {deductionCount > 0 && ` · ${deductionCount} desconto${deductionCount > 1 ? 's' : ''}`}
                            {' · '}
                        </>
                    )}
                    {!isPayslip && r.category && (
                        <>
                            <span className="size-2 rounded-full" style={{ background: r.category.color ?? '#9aa39f' }} aria-hidden />
                            {r.category.name}{' · '}
                        </>
                    )}
                    {r.account.name}
                    {r.variable && ' · valor varia'}
                </span>
            </button>

            <span className="flex flex-col items-end leading-tight">
                <span className={cn('font-medium whitespace-nowrap tabular-nums', isIncome && 'text-income')}>
                    {!transaction && r.variable && '≈ '}
                    {isIncome ? '+ ' : ''}
                    {formatBRL(value)}
                </span>
                {isPayslip && (
                    <span className="text-xs text-muted">{transaction ? 'líquido' : 'líquido esperado'}</span>
                )}
            </span>

            <button
                type="button"
                onClick={onStatus}
                disabled={busy}
                className={cn(
                    'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm whitespace-nowrap disabled:opacity-50',
                    status === 'PAID' && 'bg-success-bg-strong font-semibold text-brand',
                    status === 'OVERDUE' && 'border border-expense font-medium text-expense hover:bg-danger-bg',
                    status === 'PENDING' && 'border border-field hover:border-brand-strong',
                )}
            >
                {status === 'PAID' && <Check className="size-4" aria-hidden />}
                {busy ? 'Salvando…' : statusLabel}
            </button>
        </li>
    );
}

function CollapsedList({
    title,
    items,
    onEdit,
}: {
    title: string;
    items: Recurrence[];
    onEdit: (r: Recurrence) => void;
}) {
    return (
        <details className="rounded-2xl border border-line bg-surface px-[18px] py-3">
            <summary className="cursor-pointer text-[15px] font-medium text-muted">
                {title} ({items.length})
            </summary>
            <ul className="mt-2">
                {items.map((r) => (
                    <li key={r.id} className="border-t border-divider first:border-t-0">
                        <button type="button" onClick={() => onEdit(r)} className="flex min-h-12 w-full items-center justify-between gap-3 py-2.5 text-left hover:text-brand">
                            <span>
                                {r.description}
                                <span className="block text-[13px] text-muted">
                                    Dia {r.dayOfMonth} · de {r.startDate.slice(5, 7)}/{r.startDate.slice(0, 4)}
                                    {r.endDate ? ` até ${r.endDate.slice(5, 7)}/${r.endDate.slice(0, 4)}` : ''}
                                </span>
                            </span>
                            <span className="whitespace-nowrap tabular-nums text-muted">{formatBRL(r.amount)}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </details>
    );
}