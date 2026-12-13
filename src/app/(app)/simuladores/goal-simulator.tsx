'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useGoals } from '@/hooks/goals/use-goals';
import { useInvestmentRates } from '@/hooks/investments/use-investments';
import { currentMonth, formatAmountInput, formatBRL, isValidMonth, monthLabel, parseBRL, shiftMonth } from '@/lib/format';
import { monthlyNeeded, monthsBetween, monthsToReach, netValue } from '@/lib/simulator';
import { goalFromSimulationHref } from '@/lib/goal-from-simulation';
import { cn } from '@/lib/utils';
import { inputClass, labelClass } from '@/lib/form-styles';
import type { Goal } from '@/core/domain/goal/goal.types';
import { ChoiceChips, MoneyField, percentText } from './fields';
import { GrowthChart } from './growth-chart';

type RateOption = 'NONE' | 'CDI100' | 'CDI110' | 'POUPANCA';

const CUSTOM = 'custom';
const monthText = (month: string) => monthLabel(month).toLowerCase();

/** Quanto guardar por mês para uma meta, e quando chega guardando outro valor. */
export function GoalSimulator() {
    const goals = useGoals();
    const rates = useInvestmentRates();
    const start = currentMonth();
    const open = (goals.data ?? []).filter((g) => g.status === 'ACTIVE' && !g.reached);

    const [goalId, setGoalId] = useState<string | null>(null);
    const [target, setTarget] = useState('10.000,00');
    const [deadline, setDeadline] = useState(shiftMonth(start, 12));
    const [saved, setSaved] = useState('0,00');
    const [rateOption, setRateOption] = useState<RateOption>('CDI100');
    const [tryText, setTryText] = useState('');

    function pick(goal: Goal | null) {
        setGoalId(goal?.id ?? CUSTOM);
        setTarget(goal ? formatAmountInput(goal.targetAmount) : '10.000,00');
        setDeadline(goal?.targetDate?.slice(0, 7) ?? shiftMonth(start, 12));
        setSaved(goal ? formatAmountInput(goal.saved) : '0,00');
        setTryText(goal && Number(goal.pace) > 0 ? formatAmountInput(goal.pace) : '');
    }

    // Antes de escolher, a primeira meta aberta (ou valores livres, se não houver)
    const current = goalId ?? (open[0]?.id ?? CUSTOM);
    if (goalId === null && open[0]) pick(open[0]);

    const cdi = rates.data?.cdi ? Number(rates.data.cdi.annual) : null;
    const poupanca = Number(rates.data?.poupanca.annual ?? 0);
    const rateChoices: { value: RateOption; label: string; annual: number; exempt: boolean }[] = [
        { value: 'NONE', label: 'Sem render', annual: 0, exempt: true },
        ...(cdi === null
            ? []
            : [
                { value: 'CDI100' as const, label: '100% do CDI', annual: cdi, exempt: false },
                { value: 'CDI110' as const, label: '110% do CDI', annual: cdi * 1.1, exempt: false },
            ]),
        ...(rates.data ? [{ value: 'POUPANCA' as const, label: 'Poupança', annual: poupanca, exempt: true }] : []),
    ];
    const chosen = rateChoices.find((r) => r.value === rateOption) ?? rateChoices[0];

    const T = Math.max(parseBRL(target) ?? 0, 0);
    const S = Math.max(parseBRL(saved) ?? 0, 0);
    const N = isValidMonth(deadline) ? monthsBetween(start, deadline) : 0;
    const base = { initial: S, annualRate: chosen.annual, exempt: chosen.exempt };
    const valid = T > 0 && N >= 1;
    const needed = valid ? monthlyNeeded(base, T, N) : 0;
    const flat = valid ? Math.max(0, (T - S) / N) : 0;
    const done = valid && needed === 0;
    const interestShare = valid && T > S && !done ? Math.max(0, 1 - (needed * N) / (T - S)) : 0;

    const tryValue = tryText.trim() ? parseBRL(tryText) : null;
    const trying = valid && tryValue !== null && tryValue >= 0;
    const reach = trying ? monthsToReach({ ...base, monthly: tryValue }, T) : null;
    const horizon = Math.max(N, Math.min(reach ?? N * 2, N * 2));
    const curve = trying ? Array.from({ length: horizon + 1 }, (_, m) => netValue({ ...base, monthly: tryValue }, m)) : [];

    let tryResult = '';
    if (trying) {
        if (reach === null) tryResult = `Com ${formatBRL(tryValue)} por mês, a meta não chega em 50 anos.`;
        else {
            const diff = N - reach;
            const when = monthText(shiftMonth(start, reach));
            const months = (k: number) => `${k} ${k === 1 ? 'mês' : 'meses'}`;
            tryResult = `Com ${formatBRL(tryValue)} por mês, você chega lá em ${when}${diff > 0 ? `, ${months(diff)} antes do prazo.` : diff < 0 ? `, ${months(-diff)} depois do prazo.` : ', bem no prazo.'
                }`;
        }
    }

    const percent = T > 0 ? Math.min(100, (S / T) * 100) : 0;

    return (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start">
            <div className="flex flex-col gap-4 sm:gap-5">
                <ChoiceChips
                    label="Qual meta"
                    options={[...open.map((g) => ({ value: g.id, label: g.name })), { value: CUSTOM, label: 'Outro valor' }]}
                    value={current}
                    onChange={(id) => pick(open.find((g) => g.id === id) ?? null)}
                />

                <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5 sm:py-5">
                    <div className="grid grid-cols-2 gap-2.5">
                        <MoneyField label="Quanto quer juntar" value={target} onChange={setTarget} />
                        <label className={labelClass}>
                            Até quando
                            <input
                                type="month"
                                value={deadline}
                                min={shiftMonth(start, 1)}
                                onChange={(e) => setDeadline(e.target.value)}
                                className={cn(inputClass, 'px-2.5')}
                            />
                        </label>
                    </div>

                    <MoneyField label="Já guardado" value={saved} onChange={setSaved} />
                    <div className="-mt-2 flex flex-col gap-1.5">
                        <div
                            className="h-2 overflow-hidden rounded-full bg-segment"
                            role="img"
                            aria-label={`${Math.round(percent)}% da meta guardado`}
                        >
                            <div className="h-full rounded-full bg-series-1" style={{ width: `${percent}%` }} />
                        </div>
                        {current !== CUSTOM && (
                            <p className="text-[13px] text-muted">
                                {Math.round(percent)}% da meta, contando o saldo e os investimentos ligados a ela.
                            </p>
                        )}
                    </div>

                    <ChoiceChips label="Rendendo" options={rateChoices} value={chosen.value} onChange={setRateOption} columns={2} />
                    {chosen.value !== 'NONE' && (
                        <p className="-mt-2 text-[13px] text-muted">
                            {chosen.value === 'POUPANCA'
                                ? `0,5% ao mês (${percentText(chosen.annual)} ao ano) + TR, sem IR.`
                                : `${percentText(chosen.annual)} ao ano, com o IR da tabela regressiva.`}
                        </p>
                    )}
                </section>
            </div>

            <div className="flex flex-col gap-4 sm:gap-5">
                {!valid && (
                    <p className="rounded-2xl border border-line bg-surface px-4 py-4 text-sm text-muted sm:px-5">
                        Informe quanto quer juntar e um mês depois de {monthText(start)}.
                    </p>
                )}

                {valid && done && (
                    <p className="rounded-xl bg-success-bg px-3.5 py-3 text-sm font-semibold text-brand">
                        O que já está guardado chega lá sozinho até {monthText(deadline)}, só rendendo.
                    </p>
                )}

                {valid && !done && (
                    <section className="rounded-2xl bg-forest px-4 py-4 text-white sm:px-5 sm:py-[18px]">
                        <p className="text-[13px] text-forest-muted sm:text-sm">Guarde por mês</p>
                        <p className="mt-1 font-display text-[32px] leading-tight font-semibold tabular-nums sm:text-[38px]">
                            {formatBRL(needed)}
                        </p>
                        <p className="text-[13px] text-forest-text">
                            por {N} {N === 1 ? 'mês' : 'meses'}, até {monthText(deadline)}
                        </p>
                        <dl className="mt-3 flex flex-col gap-2 border-t border-forest-3 pt-3 text-sm">
                            <div className="flex justify-between gap-3">
                                <dt className="text-forest-muted">Sem render, seria</dt>
                                <dd className="font-semibold tabular-nums">{formatBRL(flat)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-forest-muted">O rendimento paga</dt>
                                <dd className="font-semibold text-lime tabular-nums">{Math.round(interestShare * 100)}% do caminho</dd>
                            </div>
                        </dl>
                        {current === CUSTOM && (
                            <Link
                                href={goalFromSimulationHref(T, deadline)}
                                className="mt-4 flex h-11 items-center justify-center rounded-xl bg-lime px-4 text-sm font-semibold text-forest hover:opacity-90"
                            >
                                Criar esta meta
                            </Link>
                        )}
                    </section>
                )}

                {valid && (
                    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5 sm:py-[18px]">
                        <h2 className="font-display text-lg font-semibold">E se eu guardar outro valor?</h2>
                        <div className="max-w-[220px]">
                            <MoneyField label="Por mês" value={tryText} onChange={setTryText} />
                        </div>
                        {trying ? (
                            <>
                                <p className="text-[15px]">{tryResult}</p>
                                <GrowthChart
                                    start={start}
                                    values={curve}
                                    target={T}
                                    deadline={N}
                                    marker={reach}
                                    label={tryResult}
                                    valueName="Na meta"
                                />
                            </>
                        ) : (
                            <p className="text-sm text-muted">Digite um valor para ver quando a meta chega.</p>
                        )}
                    </section>
                )}

                <p className="text-[13px] leading-relaxed text-muted">
                    Valores líquidos, já com o IR. A taxa fica igual no período todo.{' '}
                    {current !== CUSTOM && (
                        <Link href="/metas" className="font-medium text-brand hover:underline">
                            Ver metas
                        </Link>
                    )}
                </p>
            </div>
        </div>
    );
}