'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Plus } from 'lucide-react';
import { useForecast } from '@/hooks/forecast/use-forecast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatAmountInput, formatBRL, formatDayMonth, monthLabel, monthName, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass } from '@/lib/form-styles';
import type { ForecastParams, PayoffStrategy } from '@/core/domain/forecast/forecast.types';
import { NoIncomeHint, forecastHasNoIncome } from '@/components/forecast/no-income-hint';
import { BalanceChart } from './balance-chart';

const HORIZONS = [3, 6, 12] as const;

const BASIS_TEXT = {
    LAST_MONTHS: (n: number) => `média dos últimos ${n} ${n === 1 ? 'mês' : 'meses'}`,
    CURRENT_MONTH_PACE: () => 'ritmo deste mês projetado para o mês inteiro (ainda não há meses completos)',
    CURRENT_MONTH_SO_FAR: () => 'o que você já gastou neste mês (ainda é cedo para projetar o ritmo)',
    MANUAL: () => 'valor informado por você',
    NONE: () => 'ainda não há gastos para calcular',
};

export function ForecastView() {
    const [months, setMonths] = useState<number>(6);
    const [variableInput, setVariableInput] = useState('');
    const [extraInput, setExtraInput] = useState('');
    const [strategy, setStrategy] = useState<PayoffStrategy>('AVALANCHE');

    const variableValue = variableInput.trim() ? parseBRL(variableInput) : null;
    const extraValue = extraInput.trim() ? parseBRL(extraInput) : null;
    // Debounce numa string: objeto novo a cada render faria o debounce disparar sem parar
    const paramsKey = useDebouncedValue(
        JSON.stringify({
            months,
            ...(variableValue !== null && variableValue >= 0 && { variableMonthly: variableValue }),
            ...(extraValue !== null && extraValue > 0 && { debtExtra: extraValue, strategy }),
        }),
    );
    const params = useMemo(() => JSON.parse(paramsKey) as ForecastParams, [paramsKey]);

    const query = useForecast(params);
    const f = query.data;

    const maxFlow = f ? Math.max(1, ...f.items.flatMap((i) => [Number(i.income), Number(i.expense)])) : 1;
    const plannedItems = f?.items.flatMap((i) => i.planned.map((p) => ({ ...p, month: i.month }))) ?? [];
    const invoiceItems = f?.items.flatMap((i) => i.invoices) ?? [];
    const lowestNegative = f ? Number(f.lowest.balance) < 0 : false;
    const noIncome = f ? forecastHasNoIncome(f) : false;

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Previsão</h1>
                    <p className="text-sm text-muted sm:text-[15px]">Quanto vai entrar, sair e sobrar nos próximos meses.</p>
                </div>
                <div role="group" aria-label="Período" className="flex rounded-xl bg-segment p-1">
                    {HORIZONS.map((h) => (
                        <button
                            key={h}
                            type="button"
                            aria-pressed={months === h}
                            onClick={() => setMonths(h)}
                            className={cn('h-10 rounded-[9px] px-3.5 text-[15px]', months === h ? 'bg-surface font-semibold text-ink' : 'text-ink-soft hover:text-ink')}
                        >
                            {h} meses
                        </button>
                    ))}
                </div>
            </header>

            {query.isError && (
                <p role="alert" className={errorAlertClass}>{getErrorMessage(query.error, 'Não foi possível calcular a previsão')}</p>
            )}
            {!f && query.isLoading && <p className="text-muted">Calculando…</p>}

            {f && (
                <div className={cn('flex flex-col gap-5', query.isFetching && 'opacity-70 transition-opacity')}>
                    <section aria-label="Resumo" className="grid grid-cols-2 gap-2.5 max-sm:[&>:last-child:nth-child(even)]:col-span-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] sm:gap-3.5">
                        <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                            <div className="text-[13px] text-muted sm:text-sm">Saldo hoje</div>
                            <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">{formatBRL(f.startingBalance)}</div>
                        </div>
                        <div className="col-span-2 rounded-2xl bg-forest px-4 py-3.5 text-white max-sm:order-first sm:col-span-1 sm:px-5 sm:py-[18px]">
                            <div className="text-[13px] text-forest-muted sm:text-sm">Fim de {monthLabel(f.items.at(-1)!.month).toLowerCase()}</div>
                            <div className={cn('mt-1 font-display text-[28px] leading-tight font-semibold sm:text-[32px]', Number(f.endBalance) < 0 ? 'text-forest-negative' : 'text-lime')}>
                                {formatBRL(f.endBalance)}
                            </div>
                            <div className="text-xs sm:text-[13px] text-forest-ink">saldo previsto</div>
                        </div>
                        <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                            <div className="text-[13px] text-muted sm:text-sm">Mês mais apertado</div>
                            <div className={cn('mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]', lowestNegative && 'text-expense')}>
                                {monthName(f.lowest.month)}
                            </div>
                            <div className={cn('text-xs sm:text-[13px]', lowestNegative ? 'font-medium text-expense' : 'text-muted')}>
                                saldo cai para {formatBRL(f.lowest.balance)}
                            </div>
                        </div>
                        <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                            <div className="text-[13px] text-muted sm:text-sm">Dívidas terminam em</div>
                            <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">
                                {f.assumptions.debtsFreeMonth ? monthLabel(f.assumptions.debtsFreeMonth) : '—'}
                            </div>
                            <div className="text-xs sm:text-[13px] text-muted">
                                {f.assumptions.debtsFreeMonth
                                    ? Number(f.assumptions.debtExtra) > 0
                                        ? `com ${formatBRL(f.assumptions.debtExtra)} extra por mês`
                                        : 'pagando só as parcelas'
                                    : 'pagando só as parcelas, não quitam'}
                            </div>
                        </div>
                    </section>

                    {noIncome && <NoIncomeHint />}
                    {f.firstNegativeMonth && !noIncome && (
                        <p className="flex items-start gap-2.5 rounded-xl bg-danger-bg px-3.5 py-3 text-sm text-danger-ink">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                            Pela previsão, o saldo fica negativo em {monthName(f.firstNegativeMonth)}. Dá para ajustar o gasto do dia a dia
                            ou o extra das dívidas abaixo e ver o efeito na hora.
                        </p>
                    )}
                    {f.warnings.map((w) => (
                        <p key={w} className="flex items-start gap-2.5 rounded-xl bg-warn-bg px-3.5 py-3 text-sm text-warn-ink">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                            {w}
                        </p>
                    ))}

                    <section className="rounded-2xl border border-line bg-surface p-5">
                        <h2 className="mb-2 font-display text-xl font-semibold">Saldo previsto</h2>
                        <BalanceChart
                            startingBalance={Number(f.startingBalance)}
                            points={f.items.map((i) => ({ month: i.month, balance: Number(i.endBalance) }))}
                        />
                    </section>

                    <div className="flex flex-wrap items-start gap-5">
                        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
                            <div className="rounded-2xl border border-line bg-surface p-5">
                                <h2 className="font-display text-xl font-semibold">Entradas e saídas por mês</h2>
                                <div className="mt-1 mb-3 flex flex-wrap gap-x-5 text-[13px] text-muted">
                                    <span><span className="mr-1.5 inline-block size-3 rounded-[3px] bg-income align-[-1px]" />Entradas</span>
                                    <span><span className="mr-1.5 inline-block size-3 rounded-[3px] bg-expense-bar align-[-1px]" />Saídas</span>
                                </div>
                                <div className="flex flex-col gap-2.5">
                                    {f.items.map((i) => (
                                        <div key={i.month} className="grid grid-cols-[3.2em_minmax(0,1fr)_7.5em] items-center gap-3 text-sm">
                                            <span className="font-medium">{monthName(i.month).slice(0, 3)}</span>
                                            <span className="flex flex-col gap-[3px]">
                                                <span className="block h-2.5 rounded-r bg-income" style={{ width: `${(Number(i.income) / maxFlow) * 100}%` }} />
                                                <span className="block h-2.5 rounded-r bg-expense-bar" style={{ width: `${(Number(i.expense) / maxFlow) * 100}%` }} />
                                            </span>
                                            <span className={cn('text-right font-semibold whitespace-nowrap tabular-nums', Number(i.net) < 0 && 'text-expense')}>
                                                {Number(i.net) >= 0 ? '+ ' : '− '}
                                                {formatBRL(Math.abs(Number(i.net)))}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-3 text-[13px] text-muted">
                                    À direita, o que sobra (ou falta) em cada mês.
                                    {f.items[0] && ' No mês atual, só entra o que ainda não aconteceu.'}
                                </p>
                            </div>

                            <div className="rounded-2xl border border-line bg-surface p-5">
                                <h2 className="mb-2 font-display text-xl font-semibold">Detalhe mês a mês</h2>
                                {/* Tabela quando cabe; um bloco por mês quando o espaço é estreito (celular) */}
                                <div className="@container">
                                    <ul className="flex flex-col @[880px]:hidden">
                                        {f.items.map((i) => {
                                            const plannedNet = Number(i.plannedIncome) - Number(i.plannedExpense);
                                            const rows: { label: string; value: string; tone?: string }[] = [
                                                { label: 'Entradas', value: formatBRL(i.fixedIncome), tone: 'text-income' },
                                                { label: 'Contas fixas', value: formatBRL(i.fixedExpense) },
                                                { label: 'Dívidas', value: formatBRL(i.debtPayments) },
                                                { label: 'Cartões', value: formatBRL(i.cardInvoices) },
                                                { label: 'Dia a dia', value: formatBRL(i.variableExpense) },
                                                {
                                                    label: 'Previstos',
                                                    value: plannedNet === 0 ? '—' : `${plannedNet > 0 ? '+' : '−'} ${formatBRL(Math.abs(plannedNet))}`,
                                                    tone: plannedNet > 0 ? 'text-income' : undefined,
                                                },
                                            ];
                                            return (
                                                <li key={i.month} className="border-t border-divider py-3 first:border-t-0 first:pt-1">
                                                    <div className="flex items-baseline justify-between gap-3">
                                                        <span className="font-semibold">{monthLabel(i.month)}</span>
                                                        <span className="text-[13px] whitespace-nowrap text-muted">
                                                            saldo final{' '}
                                                            <span
                                                                className={cn(
                                                                    'text-[15px] font-semibold text-ink tabular-nums',
                                                                    Number(i.endBalance) < 0 && 'text-expense',
                                                                )}
                                                            >
                                                                {formatBRL(i.endBalance)}
                                                            </span>
                                                        </span>
                                                    </div>
                                                    <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-2 text-[13px] tabular-nums @[560px]:grid-cols-6">
                                                        {rows.map((r) => (
                                                            <div key={r.label} className="min-w-0">
                                                                <dt className="text-[12px] text-muted">{r.label}</dt>
                                                                <dd className={cn('whitespace-nowrap', r.tone)}>{r.value}</dd>
                                                            </div>
                                                        ))}
                                                    </dl>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    <table className="hidden w-full border-collapse text-sm tabular-nums @[880px]:table">
                                        <thead>
                                            <tr className="text-[13px] text-muted">
                                                <th className="px-1.5 py-2 text-left font-medium">Mês</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Entradas</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Contas fixas</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Dívidas</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Cartões</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Dia a dia</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Previstos</th>
                                                <th className="px-1.5 py-2 text-right font-medium">Saldo final</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {f.items.map((i) => {
                                                const plannedNet = Number(i.plannedIncome) - Number(i.plannedExpense);
                                                return (
                                                    <tr key={i.month} className="border-t border-divider">
                                                        <td className="px-1.5 py-2 font-medium whitespace-nowrap">{monthLabel(i.month)}</td>
                                                        <td className="px-1.5 py-2 text-right whitespace-nowrap text-income">{formatBRL(i.fixedIncome)}</td>
                                                        <td className="px-1.5 py-2 text-right whitespace-nowrap">{formatBRL(i.fixedExpense)}</td>
                                                        <td className="px-1.5 py-2 text-right whitespace-nowrap">{formatBRL(i.debtPayments)}</td>
                                                        <td className="px-1.5 py-2 text-right whitespace-nowrap">{formatBRL(i.cardInvoices)}</td>
                                                        <td className="px-1.5 py-2 text-right whitespace-nowrap">{formatBRL(i.variableExpense)}</td>
                                                        <td className={cn('px-1.5 py-2 text-right whitespace-nowrap', plannedNet > 0 && 'text-income')}>
                                                            {plannedNet === 0 ? '—' : `${plannedNet > 0 ? '+' : '−'} ${formatBRL(Math.abs(plannedNet))}`}
                                                        </td>
                                                        <td className={cn('px-1.5 py-2 text-right font-semibold whitespace-nowrap', Number(i.endBalance) < 0 && 'text-expense')}>
                                                            {formatBRL(i.endBalance)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </section>

                        <aside className="flex flex-[1_1_300px] flex-col gap-4">
                            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
                                <h2 className="font-display text-xl font-semibold">Premissas</h2>

                                <label className="flex flex-col gap-1.5 text-sm font-medium">
                                    Gasto do dia a dia por mês
                                    <input
                                        inputMode="decimal"
                                        value={variableInput}
                                        onChange={(e) => setVariableInput(e.target.value)}
                                        onBlur={() => {
                                            const v = parseBRL(variableInput);
                                            if (v !== null) setVariableInput(formatAmountInput(v));
                                        }}
                                        placeholder={formatAmountInput(f.assumptions.variableMonthly)}
                                        className={inputClass}
                                    />
                                    <span className="text-[13px] font-normal text-muted">
                                        Mercado, transporte, lazer… Padrão: {formatBRL(f.assumptions.variableMonthly)},{' '}
                                        {BASIS_TEXT[f.assumptions.variableBasis](f.assumptions.variableBasisMonths)}.
                                        {Number(f.assumptions.variableSpentThisMonth) > 0 &&
                                            ` Neste mês você já gastou ${formatBRL(f.assumptions.variableSpentThisMonth)}.`}
                                    </span>
                                    {variableInput && (
                                        <button type="button" onClick={() => setVariableInput('')} className="self-start text-[13px] font-medium text-brand hover:underline">
                                            Voltar ao valor calculado
                                        </button>
                                    )}
                                </label>

                                <label className="flex flex-col gap-1.5 text-sm font-medium">
                                    Extra por mês para as dívidas
                                    <input
                                        inputMode="decimal"
                                        value={extraInput}
                                        onChange={(e) => setExtraInput(e.target.value)}
                                        onBlur={() => {
                                            const v = parseBRL(extraInput);
                                            if (v !== null) setExtraInput(formatAmountInput(v));
                                        }}
                                        placeholder="0,00"
                                        className={inputClass}
                                    />
                                </label>
                                {extraValue !== null && extraValue > 0 && (
                                    <div role="group" aria-label="Estratégia" className="grid grid-cols-2 gap-1.5">
                                        {(['AVALANCHE', 'SNOWBALL'] as const).map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                aria-pressed={strategy === s}
                                                onClick={() => setStrategy(s)}
                                                className={cn('h-11 rounded-[10px] text-sm', strategy === s ? 'border-2 border-brand-strong bg-brand-soft font-semibold' : 'border border-field')}
                                            >
                                                {s === 'AVALANCHE' ? 'Juros maiores primeiro' : 'Menor saldo primeiro'}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <Link href="/simuladores?aba=dividas" className="text-[13px] font-medium text-brand hover:underline">
                                    Ver o plano de quitação completo
                                </Link>
                            </section>

                            {invoiceItems.length > 0 && (
                                <section className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5">
                                    <h2 className="font-display text-xl font-semibold">Faturas de cartão</h2>
                                    <p className="text-[13px] text-muted">
                                        Saem da conta no vencimento. Incluem as parcelas já lançadas.
                                    </p>
                                    <ul className="text-sm">
                                        {invoiceItems.map((inv) => (
                                            <li
                                                key={`${inv.cardId}-${inv.invoiceMonth}`}
                                                className="flex justify-between gap-3 border-t border-divider py-2 first:border-t-0"
                                            >
                                                <span>
                                                    {inv.cardName}
                                                    <span className={cn('block text-[13px]', inv.status === 'OVERDUE' ? 'text-expense' : 'text-muted')}>
                                                        {inv.status === 'OVERDUE' ? 'Vencida em' : 'Vence'} {formatDayMonth(inv.dueDate)}
                                                    </span>
                                                </span>
                                                <span className="font-medium whitespace-nowrap text-expense tabular-nums">
                                                    − {formatBRL(inv.amount)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                    <Link href="/cartoes" className="text-[13px] font-medium text-brand hover:underline">
                                        Ver cartões
                                    </Link>
                                </section>
                            )}

                            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5">
                                <h2 className="font-display text-xl font-semibold">Valores previstos</h2>
                                {plannedItems.length === 0 ? (
                                    <p className="text-sm text-muted">
                                        Nenhum. Para prever um IPVA, 13º ou PLR, crie um lançamento com a data futura e desmarque “já pago”.
                                    </p>
                                ) : (
                                    <ul className="text-sm">
                                        {plannedItems.map((p, idx) => (
                                            <li key={`${p.date}-${idx}`} className="flex justify-between gap-3 border-t border-divider py-2 first:border-t-0">
                                                <span>
                                                    {p.description}
                                                    <span className="block text-[13px] text-muted">{formatDayMonth(p.date)}</span>
                                                </span>
                                                <span className={cn('font-medium whitespace-nowrap tabular-nums', p.type === 'INCOME' ? 'text-income' : 'text-expense')}>
                                                    {p.type === 'INCOME' ? '+ ' : '− '}
                                                    {formatBRL(p.amount)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Link
                                    href="/lancamentos?novo=1"
                                    className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-field font-medium hover:border-brand-strong"
                                >
                                    <Plus className="size-4" aria-hidden />
                                    Adicionar valor previsto
                                </Link>
                            </section>
                        </aside>
                    </div>
                </div>
            )}
        </main>
    );
}