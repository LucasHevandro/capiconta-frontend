'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Plus, TrendingDown } from 'lucide-react';
import { useDebts } from '@/hooks/debts/use-debts';
import { useDetailParam } from '@/hooks/use-detail-param';
import { formatBRL, formatDayMonth } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import type { Debt } from '@/core/domain/debt/debt.types';
import { DebtDetailPanel } from './debt-detail';
import { DebtFormDialog } from './debt-form-dialog';

/** Cores fixas por posição na lista: a mesma dívida mantém a cor entre telas. */
export const DEBT_COLORS = ['#E0643A', '#1D5FD1', '#0F8F7A', '#8A6A00', '#7C5CC4', '#C2417A'];

export function DebtsView() {
    const [includeClosed, setIncludeClosed] = useState(false);
    const debts = useDebts(includeClosed);
    const [form, setForm] = useState<{ debtId: string | null } | null>(null);
    // ?divida=<id>: no celular abre o detalhe como tela própria
    const detail = useDetailParam('divida');

    const items = debts.data?.items ?? [];
    const summary = debts.data?.summary;
    // O detalhe carrega pelo id, então funciona mesmo para dívida quitada fora da lista
    const selectedId = detail.value ?? items[0]?.id ?? null;
    // Celular com uma dívida aberta: mostra só o detalhe
    const showingDetail = Boolean(detail.value);

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            {showingDetail && (
                <button
                    type="button"
                    onClick={detail.close}
                    className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-brand hover:underline lg:hidden"
                >
                    <ArrowLeft className="size-4" aria-hidden />
                    Dívidas
                </button>
            )}

            <header className={cn('flex flex-wrap items-center justify-between gap-3', showingDetail && 'max-lg:hidden')}>
                <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Dívidas</h1>
                <div className="flex flex-wrap gap-2.5">
                    <Link
                        href="/simuladores?aba=dividas"
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-field bg-surface px-4 font-medium hover:border-brand-strong"
                    >
                        <TrendingDown className="size-4" aria-hidden />
                        Plano de quitação
                    </Link>
                    <button
                        type="button"
                        onClick={() => setForm({ debtId: null })}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
                    >
                        <Plus className="size-5" aria-hidden />
                        Nova dívida
                    </button>
                </div>
            </header>

            {summary && (
                <section aria-label="Resumo" className={cn(
                    'grid grid-cols-2 gap-2.5 max-sm:[&>:last-child:nth-child(even)]:col-span-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] sm:gap-3.5',
                    showingDetail && 'max-lg:hidden',
                )}
                >
                    <div className="col-span-2 rounded-2xl bg-forest px-4 py-3.5 text-white max-sm:order-first sm:col-span-1 sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-forest-muted sm:text-sm">Total devido</div>
                        <div className="mt-1 font-display text-[28px] leading-tight font-semibold sm:text-[32px]">{formatBRL(summary.totalBalance)}</div>
                        <div className="text-xs sm:text-[13px] text-forest-ink">
                            {summary.activeCount} {summary.activeCount === 1 ? 'dívida ativa' : 'dívidas ativas'}
                        </div>
                    </div>
                    <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-muted sm:text-sm">Parcelas do mês</div>
                        <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">{formatBRL(summary.monthlyInstallments)}</div>
                        <div className="text-xs sm:text-[13px] text-muted">soma das próximas parcelas</div>
                    </div>
                    <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-muted sm:text-sm">Juros por mês</div>
                        <div className={cn('mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]', Number(summary.monthlyInterest) > 0 && 'text-expense')}>{formatBRL(summary.monthlyInterest)}</div>
                        <div className="text-xs sm:text-[13px] text-muted">o que as dívidas custam todo mês</div>
                    </div>
                </section>
            )}

            {debts.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(debts.error, 'Não foi possível carregar as dívidas')}
                </p>
            )}

            {debts.isLoading ? (
                <p className="text-muted">Carregando…</p>
            ) : items.length === 0 && !detail.value ? (
                <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface py-12 text-center text-muted">
                    {includeClosed ? 'Nenhuma dívida cadastrada.' : 'Nenhuma dívida ativa.'}
                    <button type="button" onClick={() => setForm({ debtId: null })} className="font-medium text-brand hover:text-brand-strong">
                        Cadastrar dívida
                    </button>
                </section>
            ) : (
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                    <section
                        aria-label="Lista de dívidas"
                        className={cn('flex flex-col gap-2.5 lg:w-[360px] lg:shrink-0', showingDetail && 'max-lg:hidden')}
                    >
                        {items.map((d, index) => (
                            <DebtCard
                                key={d.id}
                                debt={d}
                                color={DEBT_COLORS[index % DEBT_COLORS.length]}
                                selected={selectedId === d.id}
                                onSelect={() => detail.open(d.id)}
                            />
                        ))}
                        <label className="mt-1 flex min-h-11 items-center gap-2.5 text-sm text-muted">
                            <input
                                type="checkbox"
                                checked={includeClosed}
                                onChange={(e) => setIncludeClosed(e.target.checked)}
                                className="size-[18px] accent-brand"
                            />
                            Mostrar quitadas e renegociadas
                        </label>
                    </section>

                    {/* No celular, o detalhe só aparece quando uma dívida foi aberta */}
                    <div className={cn('min-w-0 flex-1', !showingDetail && 'max-lg:hidden')}>
                        {selectedId && (
                            <DebtDetailPanel
                                debtId={selectedId}
                                onEdit={() => setForm({ debtId: selectedId })}
                                onOpenDebt={(id) => {
                                    setIncludeClosed(true);
                                    detail.replace(id);
                                }}
                            />
                        )}
                    </div>
                </div>
            )}

            {form && (
                <DebtFormDialog
                    key={form.debtId ?? 'new'}
                    debtId={form.debtId}
                    onClose={() => setForm(null)}
                    onCreated={(id) => detail.open(id)}
                />
            )}
        </main>
    );
}

function DebtCard({
    debt: d,
    color,
    selected,
    onSelect,
}: {
    debt: Debt;
    color: string;
    selected: boolean;
    onSelect: () => void;
}) {
    const closed = d.status !== 'ACTIVE';
    const progress = Math.round((d.progress ?? 0) * 100);

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className={cn(
                'w-full rounded-[14px] bg-surface p-4 text-left',
                // A seleção só aparece no computador; no celular a dívida abre em outra tela
                selected ? 'border border-line hover:border-field lg:border-2 lg:border-brand' : 'border border-line hover:border-field',
                closed && 'opacity-70',
            )}
        >
            <span className="flex items-baseline justify-between gap-2.5">
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                    <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden />
                    <span className="truncate">{d.name}</span>
                </span>
                <span className="font-display text-xl font-semibold whitespace-nowrap">{formatBRL(d.currentBalance)}</span>
            </span>

            <span className="mt-2.5 mb-2 block h-2 rounded bg-divider">
                <span
                    className="block h-full rounded"
                    style={{ width: `${Math.max(progress, closed ? 100 : 2)}%`, background: color }}
                />
            </span>

            <span className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13px] text-muted">
                <span>
                    {d.monthlyRate.replace('.', ',')}% a.m.
                    {d.paidInstallments !== null && d.totalInstallments && ` · ${d.paidInstallments} de ${d.totalInstallments}`}
                </span>
                <span>
                    {d.status === 'PAID_OFF'
                        ? 'Quitada'
                        : d.status === 'RENEGOTIATED'
                            ? 'Renegociada'
                            : d.payroll
                                ? 'desconto em folha'
                                : d.nextDue
                                    ? `vence ${formatDayMonth(d.nextDue.date)}`
                                    : ''}
                </span>
            </span>

            {!closed && !d.coversInterest && (
                <span className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-expense">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden />
                    A parcela não cobre os juros
                </span>
            )}
        </button>
    );
}