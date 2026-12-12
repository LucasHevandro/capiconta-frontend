'use client';

import { useState } from 'react';
import { useInvestmentRates } from '@/hooks/investments/use-investments';
import { currentMonth, formatBRL, monthLabel, parseBRL, shiftMonth } from '@/lib/format';
import { simulateInvestment } from '@/lib/simulator';
import { cn } from '@/lib/utils';
import { inputClass } from '@/lib/form-styles';
import { ChoiceChips, MoneyField, percentText } from './fields';
import { GrowthChart } from './growth-chart';

type RateKind = 'CDI' | 'PREFIXED';

const TERMS = [12, 24, 60, 120].map((m) => ({ value: m, label: m === 12 ? '1 ano' : `${m / 12} anos` }));

/** Quanto rende guardar um valor por mês: líquido no fim, IR e a curva contra o que foi guardado. */
export function InvestmentSimulator() {
    const rates = useInvestmentRates();
    const [initial, setInitial] = useState('1.000,00');
    const [monthly, setMonthly] = useState('500,00');
    const [months, setMonths] = useState(60);
    const [kind, setKind] = useState<RateKind>('CDI');
    const [rate, setRate] = useState('100');
    const [exempt, setExempt] = useState(false);

    const cdi = rates.data?.cdi ? Number(rates.data.cdi.annual) : null;
    const rateValue = parseBRL(rate.replace('%', '')) ?? 0;
    const annual = kind === 'CDI' ? (cdi === null ? null : (cdi * rateValue) / 100) : rateValue;
    const start = currentMonth();
    const result =
        annual === null
            ? null
            : simulateInvestment(
                { initial: Math.max(parseBRL(initial) ?? 0, 0), monthly: Math.max(parseBRL(monthly) ?? 0, 0), annualRate: annual, exempt },
                months,
            );

    return (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start">
            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5 sm:py-5">
                <div className="grid grid-cols-2 gap-2.5">
                    <MoneyField label="Valor inicial" value={initial} onChange={setInitial} />
                    <MoneyField label="Por mês" value={monthly} onChange={setMonthly} />
                </div>

                <ChoiceChips label="Por quanto tempo" options={TERMS} value={months} onChange={setMonths} columns={4} />

                <div className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-1 items-end gap-2.5 min-[420px]:grid-cols-2">
                        <ChoiceChips
                            label="Rende"
                            options={[
                                { value: 'CDI' as const, label: 'CDI' },
                                { value: 'PREFIXED' as const, label: 'Prefixado' },
                            ]}
                            value={kind}
                            onChange={(next) => {
                                setKind(next);
                                setRate(next === 'CDI' ? '100' : '12');
                            }}
                            columns={2}
                        />
                        <label className="relative">
                            <span className="sr-only">{kind === 'CDI' ? 'Percentual do CDI' : 'Taxa ao ano'}</span>
                            <input
                                inputMode="decimal"
                                value={rate}
                                onChange={(e) => setRate(e.target.value)}
                                className={cn(inputClass, 'h-11 pr-20 tabular-nums')}
                            />
                            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-muted">
                                {kind === 'CDI' ? '% do CDI' : '% ao ano'}
                            </span>
                        </label>
                    </div>
                    <p className="text-[13px] text-muted">
                        {kind === 'PREFIXED'
                            ? 'Taxa fixa combinada na compra (CDB prefixado, Tesouro Prefixado).'
                            : cdi === null
                                ? rates.isLoading
                                    ? 'Buscando o CDI de hoje…'
                                    : 'Não conseguimos o CDI agora. Use uma taxa prefixada ou tente mais tarde.'
                                : `CDI de hoje: ${percentText(cdi)} ao ano → ${percentText(annual ?? 0)} ao ano.`}
                    </p>
                </div>

                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
                    <input
                        type="checkbox"
                        checked={exempt}
                        onChange={(e) => setExempt(e.target.checked)}
                        className="size-5 accent-brand"
                    />
                    Isento de IR (LCI, LCA)
                </label>
            </section>

            {result && (
                <div className="flex flex-col gap-4 sm:gap-5">
                    <section className="rounded-2xl bg-forest px-4 py-4 text-white sm:px-5 sm:py-[18px]">
                        <p className="text-[13px] text-forest-muted sm:text-sm">
                            Em {monthLabel(shiftMonth(start, months)).toLowerCase()} você teria
                        </p>
                        <p className="mt-1 font-display text-[32px] leading-tight font-semibold tabular-nums sm:text-[38px]">
                            {formatBRL(result.net)}
                        </p>
                        <p className="text-[13px] text-forest-text">líquido, depois do IR</p>
                        <dl className="mt-3 flex flex-col gap-2 border-t border-forest-3 pt-3 text-sm">
                            <div className="flex justify-between gap-3">
                                <dt className="text-forest-muted">Você guardou</dt>
                                <dd className="font-semibold tabular-nums">{formatBRL(result.invested)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-forest-muted">Rendeu</dt>
                                <dd className="font-semibold text-lime tabular-nums">+ {formatBRL(result.gain)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-forest-muted">Imposto de renda</dt>
                                <dd className="font-semibold tabular-nums">{exempt ? 'isento' : `− ${formatBRL(result.ir)}`}</dd>
                            </div>
                        </dl>
                    </section>

                    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5 sm:py-[18px]">
                        <h2 className="font-display text-lg font-semibold">Como cresce</h2>
                        <div className="flex flex-wrap gap-4 text-[13px] text-muted">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-0.5 w-4 rounded bg-series-1" aria-hidden />
                                Com rendimento
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-4 border-t-2 border-dashed border-muted" aria-hidden />
                                Só o que guardou
                            </span>
                        </div>
                        <GrowthChart
                            start={start}
                            values={result.points.map((p) => p.value)}
                            reference={result.points.map((p) => p.invested)}
                            label={`Valor acumulado: ${formatBRL(result.gross)} com rendimento, ${formatBRL(result.invested)} guardados`}
                            valueName="Com rendimento"
                            referenceName="Guardado"
                        />
                    </section>

                    <p className="text-[13px] leading-relaxed text-muted">
                        A taxa fica igual no período todo, e o CDI muda. O IR segue a tabela regressiva (22,5% a 15%) sobre o
                        rendimento de cada aporte, pelo tempo que ele ficou aplicado.
                    </p>
                </div>
            )}
        </div>
    );
}