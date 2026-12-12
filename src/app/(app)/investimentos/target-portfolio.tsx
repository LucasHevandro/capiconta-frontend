'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useUpdatePortfolioTargets } from '@/hooks/investments/use-investments';
import { formatAmountInput, formatBRL, parseBRL } from '@/lib/format';
import { formatPercent, parseDecimal } from '@/lib/investments';
import { planContribution, targetsSum } from '@/lib/portfolio-target';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, primaryButtonClass } from '@/lib/form-styles';
import {
    PORTFOLIO_CLASS_LABEL,
    type PortfolioClass,
    type PortfolioSummary,
} from '@/core/domain/investment/investment.types';

export const CLASS_BG: Record<PortfolioClass, string> = {
    FIXED_INCOME: 'bg-series-1',
    STOCKS: 'bg-series-2',
    REIT: 'bg-series-3',
    INTERNATIONAL: 'bg-series-4',
    CRYPTO: 'bg-series-5',
};

const cardClass = 'rounded-2xl border border-line bg-surface p-4 sm:p-5';
const PRESETS = [200, 500, 1000, 5000];

const pct = (value: number) => formatPercent(value, { signed: false, digits: 1 });
const points = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const pointsText = (value: number) => `${points(value)} ${value === 1 ? 'ponto' : 'pontos'}`;
/** Meta como a pessoa digitou: 40%, 33,33% */
const targetText = (value: number) => `${points(value)}%`;

type Classes = PortfolioSummary['classes'];

/** Carteira ideal: meta de cada classe contra o que se tem hoje, e a divisão de um novo aporte. */
export function TargetPortfolio({ summary }: { summary: PortfolioSummary }) {
    const [editing, setEditing] = useState(false);
    const configured = summary.classes.some((c) => c.target !== null);

    return (
        <>
            {configured ? (
                <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <TargetsCard summary={summary} onEdit={() => setEditing(true)} />
                    <Contribution classes={summary.classes} />
                </div>
            ) : (
                <section className={cn(cardClass, 'flex flex-wrap items-center gap-3')}>
                    <div className="min-w-0 flex-[1_1_260px]">
                        <h2 className="font-display text-lg font-semibold">Carteira ideal</h2>
                        <p className="mt-1 text-sm text-muted">
                            Diga quanto você quer em cada classe (renda fixa, ações, FIIs, internacional, cripto).
                            Depois, a cada aporte, o app mostra quanto colocar em cada uma.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="h-11 rounded-full bg-forest px-5 text-sm font-semibold text-lime"
                    >
                        Definir carteira ideal
                    </button>
                </section>
            )}
            {editing && <TargetsDialog classes={summary.classes} onClose={() => setEditing(false)} />}
        </>
    );
}

function TargetsCard({ summary, onEdit }: { summary: PortfolioSummary; onEdit: () => void }) {
    const total = Number(summary.value);
    const scale = Math.max(...summary.classes.map((c) => Math.max(c.percent, c.target ?? 0)), 1) * 1.15;

    return (
        <section className={cardClass}>
            <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold">Carteira ideal</h2>
                <button
                    type="button"
                    onClick={onEdit}
                    className="-mr-2 min-h-11 px-2 text-sm font-semibold text-brand hover:text-brand-strong"
                >
                    Ajustar metas
                </button>
            </div>
            <p className="text-[13px] text-muted">
                {total === 0
                    ? 'Quando você investir, a barra mostra quanto tem em cada classe. O traço é a sua meta.'
                    : 'A barra é o quanto você tem hoje. O traço é a sua meta.'}
            </p>
            <ul className="mt-1">
                {summary.classes.map((c) => {
                    const target = c.target ?? 0;
                    const diff = c.percent - target;
                    const missing = (target / 100) * total - Number(c.value);
                    return (
                        <li key={c.class} className="flex flex-col gap-1.5 border-b border-divider py-2.5 last:border-b-0">
                            <div className="flex items-center gap-2.5">
                                <span className={cn('size-2.5 shrink-0 rounded-[3px]', CLASS_BG[c.class])} aria-hidden />
                                <span className="min-w-0 flex-1 text-[15px]">{PORTFOLIO_CLASS_LABEL[c.class]}</span>
                                <span className="font-medium tabular-nums">{pct(c.percent)}</span>
                                <span className="text-right text-[13px] whitespace-nowrap text-muted tabular-nums">meta {targetText(target)}</span>
                            </div>
                            <div className="relative h-2 rounded bg-segment" aria-hidden>
                                <div
                                    className={cn('absolute inset-y-0 left-0 rounded', CLASS_BG[c.class])}
                                    style={{ width: `${(c.percent / scale) * 100}%` }}
                                />
                                <div
                                    className="absolute -inset-y-[3px] w-0.5 rounded-sm bg-ink"
                                    style={{ left: `calc(${(target / scale) * 100}% - 1px)` }}
                                />
                            </div>
                            <div className="text-xs text-muted tabular-nums">
                                {total === 0
                                    ? 'Nada investido ainda'
                                    : Math.abs(diff) < 0.5
                                    ? 'Na meta'
                                    : diff > 0
                                        ? `${pointsText(Math.round(diff * 10) / 10)} acima da meta`
                                        : `${pointsText(Math.round(-diff * 10) / 10)} abaixo da meta · faltam ${formatBRL(missing)}`}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

function Contribution({ classes }: { classes: Classes }) {
    const [text, setText] = useState('');
    const amount = parseBRL(text) ?? 0;
    const plan =
        amount > 0
            ? planContribution(
                classes.map((c) => ({ class: c.class, value: Number(c.value), target: c.target ?? 0 })),
                amount,
            )
            : [];
    const buying = plan.filter((l) => l.amount > 0);
    const skipped = plan.filter((l) => l.amount === 0 && l.target > 0).map((l) => PORTFOLIO_CLASS_LABEL[l.class]);
    // Mais atrasada recebe primeiro: com pouco dinheiro, uma classe abaixo da meta pode ficar sem nada
    const skippedBelow = plan.some((l) => l.amount === 0 && l.target > 0 && l.before < l.target);

    return (
        <section className="flex flex-col gap-3.5 self-start rounded-2xl bg-forest p-4 text-white sm:p-5">
            <div>
                <h2 className="font-display text-lg font-semibold">Vou investir</h2>
                <p className="mt-1 text-[13px] text-forest-muted">
                    O valor é dividido entre as classes abaixo da meta. Nada é vendido.
                </p>
            </div>

            <label className="flex flex-col gap-1.5 text-[13px] text-forest-muted">
                Valor do aporte
                <span className="relative">
                    <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-base">R$</span>
                    <input
                        inputMode="decimal"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="0,00"
                        className="h-12 w-full rounded-xl border border-white/15 bg-white/10 pr-3.5 pl-11 text-lg font-semibold text-white tabular-nums outline-none placeholder:text-white/40 focus-visible:ring-2 focus-visible:ring-lime"
                    />
                </span>
            </label>

            <div className="grid grid-cols-4 gap-1.5">
                {PRESETS.map((v) => (
                    <button
                        key={v}
                        type="button"
                        aria-pressed={amount === v}
                        onClick={() => setText(formatAmountInput(v))}
                        className={cn(
                            'h-11 rounded-xl text-sm font-semibold',
                            amount === v ? 'bg-lime text-forest' : 'border border-white/20 hover:border-white/40',
                        )}
                    >
                        {v >= 1000 ? `${v / 1000} mil` : v}
                    </button>
                ))}
            </div>

            {buying.length > 0 ? (
                <div className="rounded-xl bg-white/5 px-3.5 py-1" aria-live="polite">
                    <ul>
                        {buying.map((l) => (
                            <li key={l.class} className="flex items-center gap-2.5 border-b border-white/10 py-2.5">
                                <span className={cn('size-2.5 shrink-0 rounded-[3px]', CLASS_BG[l.class])} aria-hidden />
                                <div className="min-w-0 flex-1">
                                    <div className="text-[15px] font-semibold">{PORTFOLIO_CLASS_LABEL[l.class]}</div>
                                    <div className="text-xs text-forest-muted tabular-nums">
                                        {pct(l.before)} → {pct(l.after)} (meta {targetText(l.target)})
                                    </div>
                                </div>
                                <span className="font-display text-lg font-semibold whitespace-nowrap text-lime tabular-nums">
                                    {formatBRL(l.amount)}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <p className="py-2.5 text-xs text-forest-muted">
                        {skipped.length === 0
                            ? 'Todas as classes recebem uma parte.'
                            : skippedBelow
                                ? `Nada vai para ${joinNames(skipped)} desta vez: o valor vai primeiro para as classes mais longe da meta.`
                                : `${joinNames(skipped)} ${skipped.length > 1 ? 'estão' : 'está'} na meta ou acima: nada vai para ${skipped.length > 1 ? 'elas' : 'ela'} agora.`}
                    </p>
                </div>
            ) : (
                <p className="text-sm text-forest-muted">Digite quanto você vai investir para ver a divisão.</p>
            )}

            <p className="text-xs text-forest-muted">
                A sugestão é por classe: os ativos você escolhe. Depois, registre a compra em cada ativo, como já faz hoje.
            </p>
        </section>
    );
}

/** Sem carteira ideal ainda: começa pelo que a pessoa tem hoje, em inteiros que somam 100. */
function startFromToday(classes: Classes): number[] {
    const rounded = classes.map((c) => Math.round(c.percent));
    const total = rounded.reduce((sum, v) => sum + v, 0);
    if (total === 0) return rounded;
    const biggest = rounded.indexOf(Math.max(...rounded));
    rounded[biggest] += 100 - total;
    return rounded;
}

function joinNames(names: string[]) {
    return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

// ─── Ajustar metas ──────────────────────────────────────────────────────────

function TargetsDialog({ classes, onClose }: { classes: Classes; onClose: () => void }) {
    const configured = classes.some((c) => c.target !== null);
    const [values, setValues] = useState<Record<PortfolioClass, string>>(() => {
        const start = configured ? classes.map((c) => c.target ?? 0) : startFromToday(classes);
        return Object.fromEntries(classes.map((c, i) => [c.class, points(start[i])])) as Record<PortfolioClass, string>;
    });
    const update = useUpdatePortfolioTargets();

    const numbers = classes.map((c) => parseDecimal(values[c.class], 2) ?? 0);
    const sum = targetsSum(numbers);
    const ok = sum === 100 && numbers.every((n) => n <= 100);

    const set = (cls: PortfolioClass, value: number) =>
        setValues((v) => ({ ...v, [cls]: points(Math.min(100, Math.max(0, value))) }));

    function submit(event: FormEvent) {
        event.preventDefault();
        if (!ok) return;
        update.mutate(
            { targets: classes.map((c, i) => ({ class: c.class, percent: numbers[i] })) },
            { onSuccess: onClose },
        );
    }

    function clear() {
        update.mutate({ targets: [] }, { onSuccess: onClose });
    }

    return (
        <Dialog open title="Carteira ideal" onClose={onClose}>
            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <p className="-mt-2 text-sm text-muted">
                    Quanto da carteira você quer em cada classe. A soma precisa dar 100%.
                </p>

                <div className="flex h-3 gap-0.5 overflow-hidden rounded-md bg-segment" aria-hidden>
                    {classes.map((c, i) =>
                        numbers[i] > 0 ? (
                            <div key={c.class} className={CLASS_BG[c.class]} style={{ flex: `${numbers[i]} 1 0` }} />
                        ) : null,
                    )}
                </div>

                <ul>
                    {classes.map((c, i) => {
                        const label = PORTFOLIO_CLASS_LABEL[c.class];
                        return (
                            <li key={c.class} className="flex items-center gap-2 border-b border-divider py-2.5">
                                <span className={cn('size-2.5 shrink-0 rounded-[3px]', CLASS_BG[c.class])} aria-hidden />
                                <div className="min-w-0 flex-1">
                                    <div className="text-[15px] leading-tight">{label}</div>
                                    <div className="text-xs text-muted tabular-nums">hoje {pct(c.percent)}</div>
                                </div>
                                <button
                                    type="button"
                                    aria-label={`Diminuir ${label}`}
                                    onClick={() => set(c.class, numbers[i] - 5)}
                                    className="size-11 shrink-0 rounded-xl border border-field bg-surface text-xl hover:border-brand-strong"
                                >
                                    −
                                </button>
                                <label className="relative w-[72px] shrink-0">
                                    <span className="sr-only">Meta de {label}</span>
                                    <input
                                        inputMode="decimal"
                                        value={values[c.class]}
                                        onChange={(e) => setValues((v) => ({ ...v, [c.class]: e.target.value }))}
                                        className="h-11 w-full rounded-xl border border-field bg-surface pr-6 pl-2 text-right text-base font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-brand"
                                    />
                                    <span className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[13px] text-muted">%</span>
                                </label>
                                <button
                                    type="button"
                                    aria-label={`Aumentar ${label}`}
                                    onClick={() => set(c.class, numbers[i] + 5)}
                                    className="size-11 shrink-0 rounded-xl border border-field bg-surface text-xl hover:border-brand-strong"
                                >
                                    +
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <p
                    aria-live="polite"
                    className={cn(
                        'rounded-xl px-3.5 py-2.5 text-sm font-semibold',
                        ok ? 'bg-success-bg text-brand' : 'bg-danger-bg text-danger-ink',
                    )}
                >
                    {ok
                        ? 'Soma 100%. Tudo certo.'
                        : sum > 100
                            ? `Soma ${points(sum)}%. Passou ${pointsText(targetsSum([sum, -100]))}.`
                            : `Soma ${points(sum)}%. ${100 - sum === 1 ? 'Falta' : 'Faltam'} ${pointsText(targetsSum([100, -sum]))}.`}
                </p>

                <p className="text-[13px] text-muted">
                    Cada ativo entra pelo tipo; BDRs já contam como Internacional. Um ETF de fora, como o IVVB11,
                    você troca no próprio ativo, em &quot;Classe na carteira&quot;.
                </p>

                {update.error && (
                    <p role="alert" className={errorAlertClass}>
                        {getErrorMessage(update.error, 'Não foi possível salvar a carteira ideal')}
                    </p>
                )}

                <button type="submit" disabled={!ok || update.isPending} className={primaryButtonClass}>
                    {update.isPending ? 'Salvando…' : 'Salvar carteira ideal'}
                </button>
                {configured && (
                    <button
                        type="button"
                        onClick={clear}
                        disabled={update.isPending}
                        className="min-h-11 self-start text-sm font-semibold text-expense"
                    >
                        Remover carteira ideal
                    </button>
                )}
            </form>
        </Dialog>
    );
}