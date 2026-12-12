'use client';

import { useState } from 'react';
import { LineChart, Plus, Wallet } from 'lucide-react';
import { useInvestments, usePortfolioPerformance, usePortfolioSummary } from '@/hooks/investments/use-investments';
import { formatBRL } from '@/lib/format';
import {
    assetSubtitle,
    assetTitle,
    currentValue,
    formatDateBR,
    formatPercent,
    formatSignedBRL,
    resultPercent,
} from '@/lib/investments';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';
import {
    INCOME_KIND_LABEL,
    INVESTMENT_KINDS,
    INVESTMENT_KIND_LABEL,
    type Investment,
    type InvestmentKind,
    type PerformancePeriod,
} from '@/core/domain/investment/investment.types';
import { PerformanceChart } from './performance-chart';
import { NewInvestmentDialog } from './new-investment-dialog';
import { AssetDetailDialog } from './asset-detail-dialog';
import { TargetPortfolio } from './target-portfolio';

/** Cor de cada tipo: sempre a mesma, na ordem fixa (paleta validada para daltonismo, claro e escuro). */
export const KIND_BG: Record<InvestmentKind, string> = {
    FIXED_INCOME: 'bg-series-1',
    STOCK: 'bg-series-2',
    REIT: 'bg-series-3',
    ETF: 'bg-series-4',
    CRYPTO: 'bg-series-5',
};

const KIND_BORDER: Record<InvestmentKind, string> = {
    FIXED_INCOME: 'border-series-1',
    STOCK: 'border-series-2',
    REIT: 'border-series-3',
    ETF: 'border-series-4',
    CRYPTO: 'border-series-5',
};

const KIND_BADGE: Record<InvestmentKind, string> = {
    FIXED_INCOME: 'RF',
    STOCK: 'AÇ',
    REIT: 'FII',
    ETF: 'ETF',
    CRYPTO: 'CR',
};

const PERIODS: { value: PerformancePeriod; label: string }[] = [
    { value: '6M', label: '6M' },
    { value: '12M', label: '12M' },
    { value: 'ALL', label: 'Tudo' },
];

const cardClass = 'rounded-2xl border border-line bg-surface p-4 sm:p-5';

export function InvestmentsView() {
    const [period, setPeriod] = useState<PerformancePeriod>('12M');
    const [filter, setFilter] = useState<InvestmentKind | 'ALL'>('ALL');
    const [creating, setCreating] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);

    const investments = useInvestments();
    const summary = usePortfolioSummary();
    const performance = usePortfolioPerformance(period);

    const list = investments.data ?? [];
    const empty = investments.data !== undefined && list.length === 0;
    const kindsInUse = INVESTMENT_KINDS.filter((k) => list.some((i) => i.kind === k));
    const shown = list.filter((i) => filter === 'ALL' || i.kind === filter);
    const error = investments.error ?? summary.error;

    return (
        <main className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-12 sm:gap-5 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Investimentos</h1>
                    {summary.data && summary.data.withoutQuote > 0 && (
                        <p className="text-sm text-muted sm:text-[15px]">
                            {summary.data.withoutQuote === 1
                                ? '1 ativo ainda sem cotação entra pelo valor pago.'
                                : `${summary.data.withoutQuote} ativos ainda sem cotação entram pelo valor pago.`}
                        </p>
                    )}
                </div>
                {!empty && (
                    <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="inline-flex h-11 items-center gap-1.5 rounded-full bg-forest px-4 font-semibold text-lime hover:bg-forest/90 dark:bg-lime dark:text-forest dark:hover:bg-lime/90"
                    >
                        <Plus className="size-4" aria-hidden />
                        Investir
                    </button>
                )}
            </header>

            {error && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(error, 'Não foi possível carregar os investimentos')}
                </p>
            )}
            {investments.isLoading && <p className="text-muted">Carregando…</p>}

            {empty && (
                <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-10 text-center">
                    <Wallet className="size-8 text-muted" aria-hidden />
                    <h2 className="font-display text-xl font-semibold">Nenhum investimento ainda</h2>
                    <p className="max-w-md text-sm text-muted">
                        Cadastre CDBs, Tesouro, ações, FIIs, ETFs e cripto. A renda fixa se atualiza pelo CDI e IPCA do
                        Banco Central, e a bolsa e a cripto pela cotação do dia.
                    </p>
                    <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-full bg-forest px-5 font-semibold text-lime hover:bg-forest/90 dark:bg-lime dark:text-forest dark:hover:bg-lime/90"
                    >
                        <Plus className="size-4" aria-hidden />
                        Cadastrar o primeiro
                    </button>
                </section>
            )}

            {!empty && summary.data && (
                <section aria-label="Resumo" className="grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:gap-3.5">
                    <div className="rounded-2xl bg-forest px-4 py-4 text-white sm:px-5 sm:py-[18px]">
                        <div className="text-[13px] text-forest-muted sm:text-sm">Patrimônio investido</div>
                        <div className="mt-1 font-display text-[30px] leading-tight font-semibold tabular-nums sm:text-[36px]">
                            {formatBRL(summary.data.value)}
                        </div>
                        {performance.data?.month ? (
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] sm:text-sm">
                                <span className="rounded-full bg-lime px-2 py-0.5 font-semibold text-forest tabular-nums">
                                    {formatPercent(performance.data.month.percent)}
                                </span>
                                <span className="text-forest-text tabular-nums">
                                    {formatSignedBRL(performance.data.month.gain)} no mês
                                </span>
                            </div>
                        ) : (
                            <p className="mt-2 text-[13px] text-forest-muted sm:text-sm">
                                O ganho do mês aparece depois da primeira foto diária da carteira.
                            </p>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                        <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                            <div className="text-[13px] text-muted sm:text-sm">Resultado</div>
                            <div
                                className={cn(
                                    'mt-1 font-display text-[22px] leading-tight font-semibold tabular-nums sm:text-[26px]',
                                    Number(summary.data.gain) < 0 ? 'text-expense' : 'text-brand',
                                )}
                            >
                                {formatSignedBRL(summary.data.gain)}
                            </div>
                            {summary.data.gainPercent !== null && (
                                <div className="text-[13px] text-muted tabular-nums">
                                    {formatPercent(summary.data.gainPercent)} sobre {formatBRL(summary.data.invested)}
                                </div>
                            )}
                        </div>
                        <div className="min-w-0 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-[18px]">
                            <div className="text-[13px] text-muted sm:text-sm">Proventos em 12 meses</div>
                            <div className="mt-1 font-display text-[22px] leading-tight font-semibold tabular-nums sm:text-[26px]">
                                {formatBRL(summary.data.incomes.total12Months)}
                            </div>
                            <div className="text-[13px] text-muted tabular-nums">
                                média de {formatBRL(summary.data.incomes.monthlyAverage)}/mês
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {!empty && list.length > 0 && (
                <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                    <section className={cardClass}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-display text-lg font-semibold">Rentabilidade acumulada</h2>
                            <div role="group" aria-label="Período" className="flex gap-1 rounded-full bg-segment p-1">
                                {PERIODS.map((p) => (
                                    <button
                                        key={p.value}
                                        type="button"
                                        aria-pressed={period === p.value}
                                        onClick={() => setPeriod(p.value)}
                                        className={cn(
                                            'h-8 min-w-11 rounded-full px-3 text-[13px] font-semibold',
                                            period === p.value ? 'bg-forest text-lime' : 'text-muted hover:text-ink',
                                        )}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <PerformanceBlock data={performance.data} loading={performance.isLoading} />
                    </section>

                    {summary.data && summary.data.allocation.length > 0 && (
                        <section className={cardClass}>
                            <h2 className="font-display text-lg font-semibold">Alocação</h2>
                            <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-md" role="img" aria-label="Alocação por tipo">
                                {summary.data.allocation.map((a) => (
                                    <div key={a.kind} className={KIND_BG[a.kind]} style={{ flex: `${Number(a.value)} 1 0` }} />
                                ))}
                            </div>
                            <ul className="mt-2">
                                {summary.data.allocation.map((a) => (
                                    <li key={a.kind} className="flex items-center gap-2.5 border-b border-divider py-2.5 last:border-b-0">
                                        <span className={cn('size-2.5 shrink-0 rounded-[3px]', KIND_BG[a.kind])} aria-hidden />
                                        <span className="flex-1 text-[15px]">{INVESTMENT_KIND_LABEL[a.kind]}</span>
                                        <span className="w-14 text-right text-sm text-muted tabular-nums">
                                            {formatPercent(a.percent, { signed: false, digits: 1 })}
                                        </span>
                                        <span className="w-28 text-right font-medium tabular-nums">{formatBRL(a.value)}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            )}

            {/* Também com a carteira vazia: dá para definir as metas antes do primeiro aporte */}
            {investments.data !== undefined && summary.data?.classes && <TargetPortfolio summary={summary.data} />}

            {list.length > 0 && (
                <section aria-label="Seus ativos" className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-semibold">Seus ativos</h2>
                        {kindsInUse.length > 1 && (
                            <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-1.5">
                                {(['ALL', ...kindsInUse] as const).map((k) => (
                                    <button
                                        key={k}
                                        type="button"
                                        aria-pressed={filter === k}
                                        onClick={() => setFilter(k)}
                                        className={cn(
                                            'h-9 rounded-full border px-3 text-[13px] font-semibold',
                                            filter === k
                                                ? 'border-forest bg-forest text-white dark:border-brand dark:bg-brand dark:text-forest'
                                                : 'border-field bg-surface hover:border-brand-strong',
                                        )}
                                    >
                                        {k === 'ALL' ? 'Todos' : INVESTMENT_KIND_LABEL[k]}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <ul className="rounded-2xl border border-line bg-surface px-4 sm:px-5">
                        {shown.map((i) => (
                            <AssetRow key={i.id} investment={i} onOpen={() => setOpenId(i.id)} />
                        ))}
                    </ul>
                </section>
            )}

            {summary.data && summary.data.incomes.thisMonth.length > 0 && (
                <section className={cardClass}>
                    <h2 className="font-display text-lg font-semibold">Proventos deste mês</h2>
                    <ul className="mt-1">
                        {summary.data.incomes.thisMonth.map((p) => (
                            <li key={p.id} className="flex items-center justify-between gap-3 border-b border-divider py-2.5 last:border-b-0">
                                <span>
                                    <span className="font-medium">{p.investment.ticker?.toUpperCase() ?? p.investment.name}</span>
                                    <span className="text-muted"> · {INCOME_KIND_LABEL[p.kind]} · {formatDateBR(p.date).slice(0, 5)}</span>
                                </span>
                                <span className="font-medium tabular-nums">{formatBRL(p.amount)}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {creating && <NewInvestmentDialog onClose={() => setCreating(false)} />}
            {openId && <AssetDetailDialog investmentId={openId} onClose={() => setOpenId(null)} />}
        </main>
    );
}

function PerformanceBlock({
    data,
    loading,
}: {
    data: ReturnType<typeof usePortfolioPerformance>['data'];
    loading: boolean;
}) {
    if (loading && !data) return <p className="mt-4 text-muted">Carregando…</p>;
    if (!data || data.points.length < 2) {
        return (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-xl bg-ground px-4 py-8 text-center">
                <LineChart className="size-7 text-muted" aria-hidden />
                <p className="max-w-sm text-sm text-muted">
                    O gráfico começa com a primeira foto diária da carteira, tirada toda noite. A partir do segundo dia ele
                    compara a sua rentabilidade com o CDI.
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 rounded bg-series-1" aria-hidden />
                    Carteira
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 border-t-2 border-dashed border-muted" aria-hidden />
                    CDI
                </span>
                {data.percentOfCdi !== null && (
                    <span className="ml-auto font-medium text-ink">{data.percentOfCdi}% do CDI no período</span>
                )}
            </div>
            <div className="mt-2">
                <PerformanceChart points={data.points} />
            </div>
            <p className="mt-1 text-[12px] text-muted">Desde {formatDateBR(data.since!)}</p>
        </>
    );
}

function AssetRow({ investment, onOpen }: { investment: Investment; onOpen: () => void }) {
    const { value, estimated } = currentValue(investment);
    const result = resultPercent(investment);

    return (
        <li className="border-b border-divider last:border-b-0">
            <button
                type="button"
                onClick={onOpen}
                className="flex min-h-16 w-full items-center gap-3 py-3 text-left hover:text-brand"
            >
            <span
                className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-xl border-l-4 bg-ground text-[12px] font-bold text-ink-soft',
                    KIND_BORDER[investment.kind],
                )}
                aria-hidden
            >
                {KIND_BADGE[investment.kind]}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{assetTitle(investment)}</span>
                <span className="block truncate text-[13px] text-muted">{assetSubtitle(investment)}</span>
            </span>
            <span className="shrink-0 text-right">
                <span className="block font-semibold tabular-nums">
                    {formatBRL(value)}
                    {estimated && <span className="sr-only"> (valor pago)</span>}
                </span>
                {result !== null && (
                    <span className={cn('block text-[13px] font-semibold tabular-nums', result < 0 ? 'text-expense' : 'text-brand')}>
                        {formatPercent(result)}
                    </span>
                )}
            </span>
            </button>
        </li>
    );
}