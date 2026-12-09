'use client';

import { useState } from 'react';
import { AlertTriangle, CalendarRange, HandCoins, Handshake, Pencil } from 'lucide-react';
import { useDebt, useReverseDebtPayment } from '@/hooks/debts/use-debts';
import { formatBRL, formatDayMonth } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import { DEBT_KIND_LABEL, PAYMENT_KIND_LABEL, type DebtPayment } from '@/core/domain/debt/debt.types';
import { DebtPaymentDialog } from './debt-payment-dialog';
import { DebtRenegotiateDialog } from './debt-renegotiate-dialog';
import { DebtScheduleDialog } from './debt-schedule-dialog';

function formatDateBR(date: string) {
    const [y, m, d] = date.split('-');
    return `${d}/${m}/${y}`;
}

const pct = (value: string) => `${value.replace('.', ',')}%`;

export function DebtDetailPanel({
    debtId,
    onEdit,
    onOpenDebt,
}: {
    debtId: string;
    onEdit: () => void;
    onOpenDebt: (id: string) => void;
}) {
    const query = useDebt(debtId);
    const reverse = useReverseDebtPayment();
    const [dialog, setDialog] = useState<'pay' | 'renegotiate' | 'schedule' | null>(null);
    const [confirmReverseId, setConfirmReverseId] = useState<string | null>(null);
    const d = query.data;

    if (query.isError) {
        return <p role="alert" className={errorAlertClass}>{getErrorMessage(query.error, 'Não foi possível carregar a dívida')}</p>;
    }
    if (!d) {
        return <section className="rounded-2xl border border-line bg-surface p-5 text-muted">Carregando…</section>;
    }

    const active = d.status === 'ACTIVE';
    const canReverse = d.status !== 'RENEGOTIATED';
    const latestPaymentId = d.payments[0]?.id;

    // Estornar (com confirmação), usado na lista do celular e na tabela do computador.
    // Desconto em folha não se estorna aqui: desfaz-se desmarcando o salário em Contas fixas
    const reverseControl = ({ id: paymentId, kind }: DebtPayment) =>
        kind === 'PAYROLL' ? (
            <span className="text-[13px] text-muted">Para desfazer, desmarque o salário em Contas fixas</span>
        ) : confirmReverseId === paymentId ? (
            <span className="inline-flex items-center gap-1">
                <button type="button" onClick={() => setConfirmReverseId(null)} className="h-9 rounded-md px-2 text-muted hover:bg-ground">
                    Não
                </button>
                <button
                    type="button"
                    disabled={reverse.isPending}
                    onClick={() =>
                        reverse.mutate(
                            { id: d.id, paymentId },
                            { onSettled: () => setConfirmReverseId(null) },
                        )
                    }
                    className="h-9 rounded-md bg-expense px-2.5 font-semibold text-white disabled:opacity-50"
                >
                    {reverse.isPending ? 'Estornando…' : 'Confirmar estorno'}
                </button>
            </span>
        ) : (
            <button
                type="button"
                onClick={() => {
                    reverse.reset();
                    setConfirmReverseId(paymentId);
                }}
                className="h-9 rounded-md px-2 text-expense hover:bg-danger-bg"
            >
                Estornar
            </button>
        );

    return (
        <section className={cn('flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5', query.isFetching && 'opacity-80')}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-display text-2xl font-semibold">{d.name}</h2>
                    <p className="mt-1 text-sm text-muted">
                        {DEBT_KIND_LABEL[d.kind]}
                        {d.creditor && ` · ${d.creditor}`}
                        {d.status === 'PAID_OFF' && ' · Quitada'}
                        {d.status === 'RENEGOTIATED' && ' · Renegociada'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {active && (
                        <button
                            type="button"
                            onClick={() => setDialog('pay')}
                            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 font-medium text-primary-ink hover:bg-primary-hover"
                        >
                            <HandCoins className="size-4" aria-hidden />
                            Registrar pagamento
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onEdit}
                        className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-field px-4 font-medium hover:border-brand-strong"
                    >
                        <Pencil className="size-4" aria-hidden />
                        Editar
                    </button>
                </div>
            </div>

            {d.renegotiatedFrom && (
                <p className="text-sm text-muted">
                    Acordo que substituiu{' '}
                    <button type="button" onClick={() => onOpenDebt(d.renegotiatedFrom!.id)} className="font-medium text-brand hover:underline">
                        {d.renegotiatedFrom.name}
                    </button>
                    .
                </p>
            )}
            {d.renegotiatedInto && (
                <p className="rounded-xl bg-tip-bg px-3.5 py-3 text-sm text-tip-ink">
                    Renegociada. Agora quem vale é o acordo{' '}
                    <button type="button" onClick={() => onOpenDebt(d.renegotiatedInto!.id)} className="font-semibold underline">
                        {d.renegotiatedInto.name}
                    </button>
                    .
                </p>
            )}
            {active && d.payroll && (
                <p className="rounded-xl bg-info-bg px-3.5 py-3 text-sm text-info-ink">
                    Descontada no holerite de <b className="font-semibold">{d.payroll.description}</b>: a parcela é registrada aqui
                    quando você recebe o salário em Contas fixas, sem sair dinheiro da conta.
                </p>
            )}
            {d.status === 'PAID_OFF' && (
                <p className="rounded-xl bg-success-bg-strong px-3.5 py-3 text-sm font-medium text-brand">
                    Dívida quitada. Ufa!
                </p>
            )}

            <dl className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3 text-sm">
                <div>
                    <dt className="text-muted">Saldo devedor</dt>
                    <dd className="text-lg font-semibold">{formatBRL(d.currentBalance)}</dd>
                </div>
                <div>
                    <dt className="text-muted">Juros</dt>
                    <dd className="text-lg font-semibold">{pct(d.monthlyRate)} a.m.</dd>
                    <dd className="text-[13px] text-muted">≈ {pct(d.annualRate)} ao ano</dd>
                </div>
                <div>
                    <dt className="text-muted">Parcela</dt>
                    <dd className="text-lg font-semibold">{formatBRL(d.installmentAmount)}</dd>
                    <dd className="text-[13px] text-muted">vence dia {d.dueDay}</dd>
                </div>
                {active && d.nextDue && (
                    <div>
                        <dt className="text-muted">Próxima</dt>
                        <dd className="text-lg font-semibold">{formatDayMonth(d.nextDue.date)}</dd>
                        <dd className="text-[13px] text-muted">
                            {d.nextDue.number ? `parcela ${d.nextDue.number}` : formatBRL(d.nextDue.amount)}
                            {d.payroll && ' · no salário'}
                        </dd>
                    </div>
                )}
                {d.paidInstallments !== null && d.totalInstallments && (
                    <div>
                        <dt className="text-muted">Parcelas pagas</dt>
                        <dd className="text-lg font-semibold">
                            {d.paidInstallments} de {d.totalInstallments}
                        </dd>
                    </div>
                )}
            </dl>

            {active && !d.coversInterest && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-danger-bg px-3.5 py-3 text-sm text-danger-ink">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden />
                    <span className="min-w-[14rem] flex-1">
                        A parcela de {formatBRL(d.installmentAmount)} não cobre os juros do mês ({formatBRL(d.monthlyInterest)}).
                        Pagando só isso, essa dívida cresce.
                    </span>
                    <button
                        type="button"
                        onClick={() => setDialog('renegotiate')}
                        className="h-10 rounded-lg bg-surface/70 px-3 font-semibold hover:bg-surface"
                    >
                        Renegociar
                    </button>
                </div>
            )}
            {active && d.coversInterest && (
                <p className="text-sm text-muted">
                    Juros deste mês: {formatBRL(d.monthlyInterest)}. Da parcela, cerca de{' '}
                    {formatBRL(Math.max(0, Number(d.installmentAmount) - Number(d.monthlyInterest)))} abatem o saldo.
                </p>
            )}

            {d.firstDueDate && active && d.nextDue && d.nextDue.date === d.firstDueDate && (
                <p className="text-sm text-muted">Em carência até {formatDateBR(d.firstDueDate)}.</p>
            )}

            {d.notes && <p className="text-sm whitespace-pre-line text-muted">{d.notes}</p>}

            <div>
                <h3 className="mb-1.5 text-base font-semibold">Pagamentos registrados</h3>
                {reverse.isError && (
                    <p role="alert" className={cn(errorAlertClass, 'mb-2')}>
                        {getErrorMessage(reverse.error, 'Não foi possível estornar')}
                    </p>
                )}
                {d.payments.length === 0 ? (
                    <p className="text-sm text-muted">Nenhum pagamento ainda.</p>
                ) : (
                    // Lista quando o painel é estreito (celular ou ao lado da lista); tabela quando cabe
                    <div className="@container">
                        <ul className="text-sm tabular-nums @[640px]:hidden">
                            {d.payments.map((p) => (
                                <li key={p.id} className="border-t border-divider py-2.5 first:border-t-0">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span>
                                            {formatDateBR(p.paidAt)} · {PAYMENT_KIND_LABEL[p.kind]}
                                        </span>
                                        <span className="font-semibold whitespace-nowrap">
                                            {p.kind === 'ADJUSTMENT' ? '—' : formatBRL(p.amount)}
                                        </span>
                                    </div>
                                    <div className="mt-0.5 text-[13px] text-muted">
                                        {p.kind === 'ADJUSTMENT' ? (
                                            <>
                                                {Number(p.principal) < 0 ? 'subiu' : 'baixou'}{' '}
                                                <span className={cn(Number(p.principal) < 0 && 'text-expense')}>
                                                    {formatBRL(Math.abs(Number(p.principal)))}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                juros <span className="text-expense">{formatBRL(p.interest)}</span>
                                                {' · '}abateu{' '}
                                                <span className={cn(Number(p.principal) < 0 && 'text-expense')}>{formatBRL(p.principal)}</span>
                                            </>
                                        )}
                                        {' · '}saldo {formatBRL(p.balanceAfter)}
                                    </div>
                                    {canReverse && p.id === latestPaymentId && (
                                        <div className="mt-1.5">{reverseControl(p)}</div>
                                    )}
                                </li>
                            ))}
                        </ul>

                        <div className="hidden @[640px]:block">
                            <table className="w-full border-collapse text-sm tabular-nums">
                                <thead>
                                    <tr className="text-[13px] text-muted">
                                        <th className="px-1.5 py-2 text-left font-medium">Data</th>
                                        <th className="px-1.5 py-2 text-left font-medium">Tipo</th>
                                        <th className="px-1.5 py-2 text-right font-medium">Pago</th>
                                        <th className="px-1.5 py-2 text-right font-medium">Juros</th>
                                        <th className="px-1.5 py-2 text-right font-medium">Abateu</th>
                                        <th className="px-1.5 py-2 text-right font-medium">Saldo depois</th>
                                        <th className="px-1.5 py-2" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {d.payments.map((p) => (
                                        <tr key={p.id} className="border-t border-divider">
                                            <td className="px-1.5 py-2 whitespace-nowrap">{formatDateBR(p.paidAt)}</td>
                                            <td className="px-1.5 py-2 whitespace-nowrap">{PAYMENT_KIND_LABEL[p.kind]}</td>
                                            <td className="px-1.5 py-2 text-right whitespace-nowrap">
                                                {p.kind === 'ADJUSTMENT' ? '—' : formatBRL(p.amount)}
                                            </td>
                                            <td className="px-1.5 py-2 text-right whitespace-nowrap text-expense">
                                                {p.kind === 'ADJUSTMENT' ? '' : formatBRL(p.interest)}
                                            </td>
                                            <td className={cn('px-1.5 py-2 text-right whitespace-nowrap', Number(p.principal) < 0 && 'text-expense')}>
                                                {formatBRL(p.principal)}
                                            </td>
                                            <td className="px-1.5 py-2 text-right whitespace-nowrap">{formatBRL(p.balanceAfter)}</td>
                                            <td className="px-1.5 py-2 text-right whitespace-nowrap">
                                                {canReverse && p.id === latestPaymentId && reverseControl(p)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
                {canReverse && d.payments.length > 0 && (
                    <p className="mt-1.5 text-[13px] text-muted">
                        Estornar desfaz o registro mais recente e devolve o saldo da dívida (num pagamento, apaga também o lançamento).
                    </p>
                )}
            </div>

            {d.installments.length > 0 && (
                <details>
                    <summary className="cursor-pointer text-base font-semibold">
                        Cronograma ({d.installments.filter((i) => i.paid).length} de {d.installments.length} pagas)
                    </summary>
                    {active && (
                        <button
                            type="button"
                            onClick={() => setDialog('schedule')}
                            className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-brand hover:bg-ground"
                        >
                            <CalendarRange className="size-4" aria-hidden />
                            Editar cronograma
                        </button>
                    )}
                    <ul className="mt-2 text-sm">
                        {d.installments.map((i) => (
                            <li key={i.id} className="flex justify-between gap-3 border-t border-divider py-2 tabular-nums">
                                <span>
                                    {i.number}ª · {formatDateBR(i.dueDate)}
                                </span>
                                <span className={cn(i.paid && 'text-brand')}>
                                    {formatBRL(i.amount)}
                                    {i.paid && ' ✓'}
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            {active && d.installments.length === 0 && (
                <button
                    type="button"
                    onClick={() => setDialog('schedule')}
                    className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-[10px] px-3 text-sm font-medium text-brand hover:bg-ground"
                >
                    <CalendarRange className="size-4" aria-hidden />
                    Parcelas com valores ou datas diferentes? Montar cronograma
                </button>
            )}

            {active && (
                <button
                    type="button"
                    onClick={() => setDialog('renegotiate')}
                    className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-[10px] px-3 text-sm font-medium text-brand hover:bg-ground"
                >
                    <Handshake className="size-4" aria-hidden />
                    Fechou um acordo com o credor? Renegociar
                </button>
            )}

            {dialog === 'pay' && <DebtPaymentDialog debt={d} onClose={() => setDialog(null)} />}
            {dialog === 'schedule' && <DebtScheduleDialog debt={d} onClose={() => setDialog(null)} />}
            {dialog === 'renegotiate' && (
                <DebtRenegotiateDialog
                    debt={d}
                    onClose={() => setDialog(null)}
                    onCreated={(id) => {
                        setDialog(null);
                        onOpenDebt(id);
                    }}
                />
            )}
        </section>
    );
}