'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { usePayoffPlan } from '@/hooks/debts/use-payoff-plan';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
    currentMonth,
    formatAmountInput,
    formatBRL,
    isValidMonth,
    monthLabel,
    parseBRL,
    shiftMonth,
} from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass } from '@/lib/form-styles';
import type {
    LumpSum,
    PayoffMode,
    PayoffScenario,
    PayoffStrategy,
} from '@/core/domain/debt/payoff-plan.types';
import { PayoffChart } from './payoff-chart';

const MODE_LABEL: Record<PayoffMode, string> = {
    AVALANCHE: 'Juros maiores primeiro',
    SNOWBALL: 'Menor saldo primeiro',
    MINIMUM: 'Só as parcelas',
};

const STRATEGIES: { value: PayoffStrategy; hint: string }[] = [
    { value: 'AVALANCHE', hint: 'O que sobra vai para a dívida de maior taxa. Paga menos juros no total.' },
    { value: 'SNOWBALL', hint: 'O que sobra vai para a menor dívida. Quita dívidas inteiras mais cedo.' },
];

interface LumpRow {
    id: number;
    month: string;
    amount: string;
}

function duration(months: number) {
    if (months < 12) return `${months} ${months === 1 ? 'mês' : 'meses'}`;
    const years = Math.floor(months / 12);
    const rest = months % 12;
    return `${years} ${years === 1 ? 'ano' : 'anos'}${rest ? ` e ${rest} ${rest === 1 ? 'mês' : 'meses'}` : ''}`;
}

function parseLumps(rows: LumpRow[]): LumpSum[] {
    return rows.flatMap((r) => {
        const amount = r.amount.trim() ? parseBRL(r.amount) : null;
        return isValidMonth(r.month) && amount !== null && amount > 0 ? [{ month: r.month, amount }] : [];
    });
}

/** `embedded`: dentro de Simuladores, sem o cabeçalho e a margem da página. */
export function PayoffPlanView({ embedded = false }: { embedded?: boolean }) {
    const thisMonth = currentMonth();
    const [strategy, setStrategy] = useState<PayoffStrategy>('AVALANCHE');
    const [extraInput, setExtraInput] = useState('');
    const [lumps, setLumps] = useState<LumpRow[]>([]);
    const nextId = useRef(1);

    // Debounce em strings (valores estáveis), e só depois monta os parâmetros
    const extraDebounced = useDebouncedValue(extraInput);
    const lumpsDebounced = useDebouncedValue(JSON.stringify(parseLumps(lumps)));

    const params = useMemo(() => {
        const extra = extraDebounced.trim() ? parseBRL(extraDebounced) : null;
        return {
            strategy,
            extraMonthly: extra !== null && extra > 0 ? extra : 0,
            lumpSums: JSON.parse(lumpsDebounced) as LumpSum[],
        };
    }, [strategy, extraDebounced, lumpsDebounced]);

    const query = usePayoffPlan(params);
    const p = query.data;

    const addLump = () => {
        const id = nextId.current++;
        setLumps((rows) => [...rows, { id, month: shiftMonth(thisMonth, 1), amount: '' }]);
    };
    const updateLump = (id: number, patch: Partial<LumpRow>) =>
        setLumps((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    const removeLump = (id: number) => setLumps((rows) => rows.filter((r) => r.id !== id));

    const hasDebts = p ? Number(p.totalBalance) > 0 : true;
    const paysOff = p?.plan.payoffMonth != null;
    const saved = p?.interestSavedVsMinimum != null ? Number(p.interestSavedVsMinimum) : null;

    const scenarios: { key: string; s: PayoffScenario; chosen?: boolean; switchable?: boolean }[] = p
        ? [
            { key: 'plan', s: p.plan, chosen: true },
            { key: 'alt', s: p.alternative, switchable: true },
            { key: 'min', s: p.minimumOnly },
        ]
        : [];
    const maxInterest = Math.max(
        1,
        ...scenarios.filter((x) => x.s.payoffMonth).map((x) => Number(x.s.totalInterest)),
    );

    const Wrapper = embedded ? 'div' : 'main';
    return (
        <Wrapper
            className={
                embedded
                    ? 'flex flex-col gap-4 sm:gap-5'
                    : 'mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10'
            }
        >
            {embedded ? (
                <p className="text-sm text-muted sm:text-[15px]">
                    Quando você fica livre das dívidas, pagando um extra por mês ou usando o 13º.{' '}
                    <Link href="/dividas" className="font-medium text-brand hover:underline">
                        Ver dívidas
                    </Link>
                </p>
            ) : (
                <header>
                    <Link href="/dividas" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
                        <ArrowLeft className="size-4" aria-hidden />
                        Dívidas
                    </Link>
                    <h1 className="mt-1 font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Plano de quitação</h1>
                    <p className="text-sm text-muted sm:text-[15px]">
                        Simule quando você fica livre das dívidas. Nada aqui é gravado: é só para planejar.
                    </p>
                </header>
            )}

            {query.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(query.error, 'Não foi possível calcular o plano')}
                </p>
            )}
            {!p && query.isLoading && <p className="text-muted">Calculando…</p>}

            {p && !hasDebts && (
                <section className="rounded-2xl border border-line bg-surface p-6 text-center">
                    <h2 className="font-display text-xl font-semibold">Nenhuma dívida ativa</h2>
                    <p className="mt-1 text-sm text-muted">Cadastre suas dívidas para montar o plano.</p>
                    <Link href="/dividas" className="mt-3 inline-block font-medium text-brand hover:underline">
                        Ir para Dívidas
                    </Link>
                </section>
            )}

            {p && hasDebts && (
                <div className="flex flex-wrap items-start gap-5">
                    {/* Controles: primeiro no celular, à direita no desktop */}
                    <aside className="flex flex-[1_1_300px] flex-col gap-4 lg:order-last">
                        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
                            <h2 className="font-display text-xl font-semibold">Estratégia</h2>
                            <div role="group" aria-label="Estratégia" className="flex flex-col gap-2">
                                {STRATEGIES.map((s) => (
                                    <button
                                        key={s.value}
                                        type="button"
                                        aria-pressed={strategy === s.value}
                                        onClick={() => setStrategy(s.value)}
                                        className={cn(
                                            'rounded-xl px-3.5 py-2.5 text-left',
                                            strategy === s.value ? 'border-2 border-brand-strong bg-brand-soft' : 'border border-field hover:border-brand-strong',
                                        )}
                                    >
                                        <span className="block text-[15px] font-semibold">{MODE_LABEL[s.value]}</span>
                                        <span className="block text-[13px] text-muted">{s.hint}</span>
                                    </button>
                                ))}
                            </div>

                            <label className="mt-1 flex flex-col gap-1.5 text-sm font-medium">
                                Extra por mês, além das parcelas
                                <input
                                    inputMode="decimal"
                                    value={extraInput}
                                    onChange={(e) => setExtraInput(e.target.value)}
                                    onBlur={() => {
                                        const v = extraInput.trim() ? parseBRL(extraInput) : null;
                                        if (v !== null) setExtraInput(formatAmountInput(v));
                                    }}
                                    placeholder="0,00"
                                    className={inputClass}
                                />
                                <span className="text-[13px] font-normal text-muted">
                                    Mesmo sem extra, quando uma dívida termina a parcela dela passa para a próxima.
                                </span>
                            </label>
                        </section>

                        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
                            <div>
                                <h2 className="font-display text-xl font-semibold">Valores pontuais</h2>
                                <p className="text-[13px] text-muted">13º, PLR, restituição… vão inteiros para as dívidas no mês.</p>
                            </div>
                            {lumps.map((r) => (
                                <div key={r.id} className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-2">
                                    <input
                                        type="month"
                                        aria-label="Mês"
                                        min={thisMonth}
                                        value={r.month}
                                        onChange={(e) => updateLump(r.id, { month: e.target.value })}
                                        className={inputClass}
                                    />
                                    <input
                                        inputMode="decimal"
                                        aria-label="Valor"
                                        placeholder="0,00"
                                        value={r.amount}
                                        onChange={(e) => updateLump(r.id, { amount: e.target.value })}
                                        onBlur={() => {
                                            const v = r.amount.trim() ? parseBRL(r.amount) : null;
                                            if (v !== null) updateLump(r.id, { amount: formatAmountInput(v) });
                                        }}
                                        className={inputClass}
                                    />
                                    <button
                                        type="button"
                                        aria-label="Remover valor pontual"
                                        onClick={() => removeLump(r.id)}
                                        className="grid size-11 place-items-center rounded-xl text-muted hover:bg-hover hover:text-expense"
                                    >
                                        <Trash2 className="size-4" aria-hidden />
                                    </button>
                                </div>
                            ))}
                            <button
                                type="button"
                                onClick={addLump}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-field font-medium hover:border-brand-strong"
                            >
                                <Plus className="size-4" aria-hidden />
                                Adicionar valor pontual
                            </button>
                        </section>
                    </aside>

                    <div className={cn('flex min-w-0 flex-[999_1_520px] flex-col gap-5', query.isFetching && 'opacity-70 transition-opacity')}>
                        <section aria-label="Resumo" className="grid grid-cols-2 gap-2.5 max-sm:[&>:last-child:nth-child(even)]:col-span-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] sm:gap-3.5">
                            <div className="col-span-2 rounded-2xl bg-forest px-4 py-3.5 text-white max-sm:order-first sm:col-span-1 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-forest-muted sm:text-sm">Livre das dívidas em</div>
                                <div className={cn('mt-1 font-display text-[28px] leading-tight font-semibold sm:text-[32px]', paysOff ? 'text-lime' : 'text-forest-negative')}>
                                    {paysOff ? monthLabel(p.plan.payoffMonth!) : 'Não quita'}
                                </div>
                                <div className="text-xs sm:text-[13px] text-forest-ink">
                                    {paysOff ? `${duration(p.plan.monthsToPayoff!)} de pagamentos` : 'em 50 anos, nesse ritmo'}
                                </div>
                            </div>
                            <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-muted sm:text-sm">Dívida hoje</div>
                                <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">{formatBRL(p.totalBalance)}</div>
                            </div>
                            <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-muted sm:text-sm">Juros até quitar</div>
                                <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px]">
                                    {paysOff ? formatBRL(p.plan.totalInterest) : '—'}
                                </div>
                                {paysOff && <div className="text-xs sm:text-[13px] text-muted">total pago {formatBRL(p.plan.totalPaid)}</div>}
                            </div>
                            <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                                <div className="text-[13px] text-muted sm:text-sm">Economia de juros</div>
                                <div className="mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[28px] text-brand">
                                    {saved !== null ? formatBRL(saved) : '—'}
                                </div>
                                <div className="text-xs sm:text-[13px] text-muted">
                                    {saved === null
                                        ? p.minimumOnly.payoffMonth === null
                                            ? 'só com as parcelas, as dívidas não terminam'
                                            : '—'
                                        : saved < 0.01
                                            ? 'coloque um extra para ver a diferença'
                                            : 'comparado a pagar só as parcelas'}
                                </div>
                            </div>
                        </section>

                        {!paysOff && (
                            <p className="flex items-start gap-2.5 rounded-xl bg-danger-bg px-3.5 py-3 text-sm text-danger-ink">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                                Nesse ritmo as dívidas não terminam: a parcela de alguma delas não cobre os juros do mês. Aumente o extra
                                por mês ou considere renegociar a de juros mais alto.
                            </p>
                        )}

                        <section className="rounded-2xl border border-line bg-surface p-5">
                            <h2 className="font-display text-xl font-semibold">Quanto você vai dever</h2>
                            <p className="mb-2 text-[13px] text-muted">Os pontos verdes marcam o mês em que cada dívida termina.</p>
                            <PayoffChart
                                startBalance={Number(p.totalBalance)}
                                timeline={p.plan.timeline.map((t) => ({ month: t.month, balance: Number(t.balance) }))}
                                markers={p.plan.debts.filter((d) => d.payoffMonth).map((d) => ({ month: d.payoffMonth!, name: d.name }))}
                            />
                            {paysOff && p.minimumOnly.balanceWhenPlanEnds && Number(p.minimumOnly.balanceWhenPlanEnds) > 0 && (
                                <p className="mt-2 text-sm text-muted">
                                    Pagando só as parcelas, em {monthLabel(p.plan.payoffMonth!)} você ainda deveria{' '}
                                    <strong className="font-semibold text-ink">{formatBRL(p.minimumOnly.balanceWhenPlanEnds)}</strong>.
                                </p>
                            )}
                        </section>

                        <section className="rounded-2xl border border-line bg-surface p-5">
                            <h2 className="mb-3 font-display text-xl font-semibold">Comparando cenários</h2>
                            <div className="flex flex-col gap-3">
                                {scenarios.map(({ key, s, chosen, switchable }) => (
                                    <div
                                        key={key}
                                        className={cn('rounded-xl px-3.5 py-3', chosen ? 'border-2 border-brand-strong' : 'border border-line')}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-semibold">
                                                {MODE_LABEL[s.mode]}
                                                {chosen && <span className="ml-2 text-[13px] font-medium text-brand">seu plano</span>}
                                            </span>
                                            {switchable && (
                                                <button
                                                    type="button"
                                                    onClick={() => setStrategy(s.mode as PayoffStrategy)}
                                                    className="text-[13px] font-medium text-brand hover:underline"
                                                >
                                                    Usar esta
                                                </button>
                                            )}
                                        </div>
                                        {s.payoffMonth ? (
                                            <>
                                                <div className="mt-1 text-sm text-muted">
                                                    Quita em {monthLabel(s.payoffMonth)} · {duration(s.monthsToPayoff!)} · juros{' '}
                                                    <span className="font-medium text-ink tabular-nums">{formatBRL(s.totalInterest)}</span>
                                                </div>
                                                <div className="mt-2 h-2 rounded-full bg-divider">
                                                    <div
                                                        className={cn('h-2 rounded-full', chosen ? 'bg-brand' : 'bg-bar-muted')}
                                                        style={{ width: `${Math.max(2, (Number(s.totalInterest) / maxInterest) * 100)}%` }}
                                                    />
                                                </div>
                                            </>
                                        ) : (
                                            <div className="mt-1 text-sm font-medium text-expense">Não quita em 50 anos</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <p className="mt-3 text-[13px] text-muted">A barra mostra o total de juros de cada cenário.</p>
                        </section>

                        <section className="rounded-2xl border border-line bg-surface p-5">
                            <h2 className="mb-2 font-display text-xl font-semibold">Ordem de quitação</h2>
                            <ol className="text-sm">
                                {p.plan.debts.map((d, i) => (
                                    <li key={d.id} className="flex items-center gap-3 border-t border-divider py-2.5 first:border-t-0">
                                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand">
                                            {i + 1}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-medium">{d.name}</span>
                                            <span className="block text-[13px] text-muted">
                                                {d.payoffMonth ? `termina em ${monthLabel(d.payoffMonth)}` : 'não termina nesse ritmo'}
                                            </span>
                                        </span>
                                        <span className="text-right whitespace-nowrap tabular-nums">
                                            {formatBRL(d.interestPaid)}
                                            <span className="block text-[13px] text-muted">de juros</span>
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    </div>
                </div>
            )}
        </Wrapper>
    );
}