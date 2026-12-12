'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useGoals } from '@/hooks/goals/use-goals';
import {
    useAddIncome,
    useAddOperation,
    useDeleteInvestment,
    useInvestment,
    useRemoveIncome,
    useRemoveOperation,
    useUpdateInvestment,
} from '@/hooks/investments/use-investments';
import { formatAmountInput, formatBRL, formatDayMonth, parseBRL, todayISO } from '@/lib/format';
import {
    assetTitle,
    formatDateBR,
    formatPercent,
    formatQuantity,
    formatSignedBRL,
    formatUnitPrice,
    parseDecimal,
    previewBuy,
    previewSell,
    rateLabel,
    resultPercent,
    resultWithIncomes,
    unitLabel,
} from '@/lib/investments';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import {
    INCOME_KIND_LABEL,
    INVESTMENT_KIND_LABEL,
    PORTFOLIO_CLASS_LABEL,
    PORTFOLIO_CLASSES,
    type Investment,
    type InvestmentIncomeKind,
} from '@/core/domain/investment/investment.types';
import { cashAccountsOf, pillClass } from './shared';

type Mode = 'buy' | 'sell' | 'income' | null;

/** Que proventos cada tipo paga (o backend recusa os outros). */
const INCOME_KINDS: Partial<Record<Investment['kind'], InvestmentIncomeKind[]>> = {
    STOCK: ['DIVIDEND', 'JCP'],
    ETF: ['DIVIDEND'],
    REIT: ['REIT_INCOME'],
};

const IR_BANDS = [
    { label: 'até 180 dias', rate: 22.5 },
    { label: '181 a 360', rate: 20 },
    { label: '361 a 720', rate: 17.5 },
    { label: 'acima de 720', rate: 15 },
];

const secondaryButton = 'h-12 rounded-xl border border-field bg-surface font-semibold hover:border-brand-strong';

interface Props {
    investmentId: string;
    onClose: () => void;
}

export function AssetDetailDialog({ investmentId, onClose }: Props) {
    const query = useInvestment(investmentId);
    const [mode, setMode] = useState<Mode>(null);
    const inv = query.data;
    const title = inv ? assetTitle(inv) : 'Investimento';

    return (
        <Dialog open title={title} onClose={onClose}>
            {query.isLoading && <p className="text-muted">Carregando…</p>}
            {query.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(query.error, 'Não foi possível carregar o investimento')}
                </p>
            )}
            {inv && (
                <div className="flex flex-col gap-4">
                    <p className="-mt-2 text-sm text-muted">
                        {inv.kind === 'FIXED_INCOME'
                            ? [inv.issuer, rateLabel(inv.indexer, inv.rate), inv.taxExempt && 'isento de IR'].filter(Boolean).join(' · ')
                            : [inv.name !== title && inv.name, INVESTMENT_KIND_LABEL[inv.kind]].filter(Boolean).join(' · ')}
                    </p>

                    {inv.kind === 'FIXED_INCOME' ? <FixedIncomeSummary inv={inv} /> : <MarketSummary inv={inv} />}

                    {!inv.archived && mode === null && <Actions inv={inv} onMode={setMode} />}
                    {mode && (
                        <OperationForm
                            inv={inv}
                            mode={mode}
                            onDone={() => setMode(null)}
                        />
                    )}

                    <GoalLink inv={inv} />
                    {inv.kind !== 'FIXED_INCOME' && <ClassPicker inv={inv} />}
                    <History inv={inv} />
                    <Danger inv={inv} onDeleted={onClose} />
                </div>
            )}
        </Dialog>
    );
}

// ─── Resumo ─────────────────────────────────────────────────────────────────

function MarketSummary({ inv }: { inv: Investment }) {
    const quantity = Number(inv.position.quantity ?? 0);
    const result = resultPercent(inv);
    const withIncomes = resultWithIncomes(inv);
    const incomes = Number(inv.position.incomes);
    const realized = Number(inv.position.realized ?? 0);
    const unit = unitLabel(inv.kind, quantity);

    return (
        <section className="rounded-2xl bg-forest px-4 py-4 text-white">
            <div className="text-[13px] text-forest-muted">Posição atual</div>
            <div className="mt-1 font-display text-[30px] leading-tight font-semibold tabular-nums">
                {inv.position.value !== null ? formatBRL(inv.position.value) : formatBRL(inv.position.invested)}
            </div>
            {inv.position.gain !== null && result !== null ? (
                <p className="mt-1 text-[13px] font-semibold text-lime tabular-nums">
                    {formatSignedBRL(inv.position.gain)} ({formatPercent(result)}) na cotação
                </p>
            ) : (
                <p className="mt-1 text-[13px] text-forest-muted">Sem cotação ainda: mostrando o valor pago.</p>
            )}
            {inv.quote && (
                <p className="text-[12px] text-forest-muted tabular-nums">
                    Cotação {formatUnitPrice(inv.quote.price)} em {new Date(inv.quote.quotedAt).toLocaleDateString('pt-BR')}
                </p>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-[12px] text-forest-muted">
                <div>
                    Quantidade
                    <span className="mt-0.5 block text-[15px] font-semibold text-white tabular-nums">
                        {formatQuantity(quantity)} {unit}
                    </span>
                </div>
                <div>
                    Preço médio
                    <span className="mt-0.5 block text-[15px] font-semibold text-white tabular-nums">
                        {inv.position.averagePrice ? formatUnitPrice(inv.position.averagePrice) : '—'}
                    </span>
                </div>
                <div>
                    Investido
                    <span className="mt-0.5 block text-[15px] font-semibold text-white tabular-nums">
                        {formatBRL(inv.position.invested)}
                    </span>
                </div>
            </div>

            {(incomes > 0 || realized !== 0) && (
                <div className="mt-3 flex flex-col gap-1 rounded-xl bg-white/10 px-3 py-2.5 text-[13px]">
                    {incomes > 0 && (
                        <div className="flex justify-between gap-3">
                            <span className="text-forest-text">Com proventos ({formatBRL(incomes)})</span>
                            {withIncomes !== null && (
                                <span className="font-semibold text-lime tabular-nums">{formatPercent(withIncomes)}</span>
                            )}
                        </div>
                    )}
                    {realized !== 0 && (
                        <div className="flex justify-between gap-3">
                            <span className="text-forest-text">Resultado das vendas</span>
                            <span className="font-semibold tabular-nums">{formatSignedBRL(realized)}</span>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

function FixedIncomeSummary({ inv }: { inv: Investment }) {
    const fi = inv.fixedIncome;
    if (!fi) return null;
    const until =
        fi.ratesUntil === null
            ? null
            : inv.indexer === 'IPCA'
                ? `Calculado com o IPCA até ${fi.ratesUntil.split('-').reverse().join('/')} (Banco Central), estimativa.`
                : `Calculado com o CDI até ${formatDateBR(fi.ratesUntil)} (Banco Central).`;

    return (
        <>
            <section className="rounded-2xl bg-forest px-4 py-4 text-white">
                <div className="text-[13px] text-forest-muted">Valor bruto hoje</div>
                <div className="mt-1 font-display text-[30px] leading-tight font-semibold tabular-nums">{formatBRL(fi.gross)}</div>
                <p className="mt-1 text-[13px] font-semibold text-lime tabular-nums">
                    {formatSignedBRL(fi.gain)}
                    {Number(inv.position.invested) > 0 &&
                        ` (${formatPercent((Number(fi.gain) / Number(inv.position.invested)) * 100)})`}
                    {inv.firstDate && ` desde ${formatDateBR(inv.firstDate)}`}
                </p>
                <dl className="mt-3 flex flex-col gap-1.5 border-t border-white/15 pt-3 text-sm">
                    <div className="flex justify-between gap-3">
                        <dt className="text-forest-muted">Aplicado</dt>
                        <dd className="tabular-nums">{formatBRL(inv.position.invested)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                        <dt className="text-forest-muted">
                            IR estimado{fi.irRate !== null && fi.irRate > 0 ? ` (${formatPercent(fi.irRate, { signed: false, digits: 1 }).replace(',0%', '%')})` : ''}
                        </dt>
                        <dd className="tabular-nums">{Number(fi.ir) > 0 ? formatBRL(-Number(fi.ir)) : formatBRL(0)}</dd>
                    </div>
                    {Number(fi.iof) > 0 && (
                        <div className="flex justify-between gap-3">
                            <dt className="text-forest-muted">IOF (menos de 30 dias)</dt>
                            <dd className="tabular-nums">{formatBRL(-Number(fi.iof))}</dd>
                        </div>
                    )}
                    <div className="flex justify-between gap-3 pt-1 text-[15px] font-semibold">
                        <dt>Líquido se resgatar hoje</dt>
                        <dd className="text-lime tabular-nums">{formatBRL(fi.net)}</dd>
                    </div>
                </dl>
                {until && <p className="mt-2 text-[12px] text-forest-muted">{until}</p>}
            </section>

            {!inv.taxExempt && (
                <section className="rounded-2xl border border-line bg-surface p-4">
                    <h3 className="font-semibold">Imposto de renda por prazo</h3>
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                        {IR_BANDS.map((b) => {
                            const current = fi.irRate === b.rate;
                            return (
                                <div
                                    key={b.rate}
                                    className={cn(
                                        'rounded-xl px-1 py-2 text-center text-[12px]',
                                        current ? 'bg-forest text-lime' : 'bg-ground text-muted',
                                    )}
                                    aria-current={current || undefined}
                                >
                                    {b.label}
                                    <span className={cn('mt-0.5 block text-[15px] font-semibold', current ? 'text-white' : 'text-ink')}>
                                        {b.rate.toLocaleString('pt-BR')}%
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    {fi.nextIrDrop && (
                        <p className="mt-2 text-[13px] text-muted">
                            A partir de {formatDateBR(fi.nextIrDrop.date)}, a alíquota cai para{' '}
                            {fi.nextIrDrop.rate.toLocaleString('pt-BR')}%.
                        </p>
                    )}
                    {fi.irRate === null && (
                        <p className="mt-2 text-[13px] text-muted">Cada aplicação está numa faixa: o IR estimado já considera isso.</p>
                    )}
                </section>
            )}
        </>
    );
}

// ─── Ações ──────────────────────────────────────────────────────────────────

function Actions({ inv, onMode }: { inv: Investment; onMode: (m: Mode) => void }) {
    const fixed = inv.kind === 'FIXED_INCOME';
    const paysIncome = Boolean(INCOME_KINDS[inv.kind]);
    return (
        <div className={cn('grid gap-2', paysIncome ? 'grid-cols-3' : 'grid-cols-2')}>
            <button type="button" onClick={() => onMode('buy')} className="h-12 rounded-xl bg-lime font-semibold text-forest hover:bg-lime/90">
                {fixed ? 'Aplicar mais' : 'Comprar'}
            </button>
            <button type="button" onClick={() => onMode('sell')} className={secondaryButton}>
                {fixed ? 'Resgatar' : 'Vender'}
            </button>
            {paysIncome && (
                <button type="button" onClick={() => onMode('income')} className={secondaryButton}>
                    Provento
                </button>
            )}
        </div>
    );
}

function OperationForm({ inv, mode, onDone }: { inv: Investment; mode: Exclude<Mode, null>; onDone: () => void }) {
    const fixed = inv.kind === 'FIXED_INCOME';
    const accounts = useAccounts();
    const cash = cashAccountsOf(accounts.data);
    const addOperation = useAddOperation();
    const addIncome = useAddIncome();
    const mutation = mode === 'income' ? addIncome : addOperation;

    const incomeKinds = INCOME_KINDS[inv.kind] ?? [];
    const [incomeKind, setIncomeKind] = useState<InvestmentIncomeKind>(incomeKinds[0] ?? 'DIVIDEND');
    const [amount, setAmount] = useState('');
    const [quantity, setQuantity] = useState('');
    const [price, setPrice] = useState(inv.quote ? inv.quote.price.replace('.', ',') : '');
    const [fees, setFees] = useState('');
    const [date, setDate] = useState(todayISO());
    const [accountId, setAccountId] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const account = accountId || cash[0]?.id || '';

    const q = parseDecimal(quantity);
    const p = parseDecimal(price);
    const f = parseBRL(fees) ?? 0;
    const preview =
        !fixed && mode !== 'income' && q && p
            ? mode === 'buy'
                ? { kind: 'buy' as const, ...previewBuy(inv.position, q, p, f) }
                : { kind: 'sell' as const, ...previewSell(inv.position, q, p, f) }
            : null;

    const titles = {
        buy: fixed ? 'Aplicar mais' : `Comprar ${assetTitle(inv)}`,
        sell: fixed ? 'Resgatar' : `Vender ${assetTitle(inv)}`,
        income: 'Registrar provento',
    };

    function submit(event: FormEvent) {
        event.preventDefault();
        if (!account) return setFormError('Cadastre uma conta antes.');
        setFormError(null);
        const done = { onSuccess: onDone };

        if (mode === 'income') {
            const value = parseBRL(amount);
            if (value === null || value <= 0) return setFormError('Informe o valor recebido.');
            return addIncome.mutate({ id: inv.id, input: { kind: incomeKind, amount: value, date, accountId: account } }, done);
        }
        const kind = mode === 'buy' ? 'BUY' : 'SELL';
        if (fixed) {
            const value = parseBRL(amount);
            if (value === null || value <= 0) return setFormError(mode === 'buy' ? 'Informe o valor aplicado.' : 'Informe o valor resgatado.');
            return addOperation.mutate({ id: inv.id, input: { kind, amount: value, date, accountId: account } }, done);
        }
        if (q === null || q <= 0) return setFormError('Informe a quantidade.');
        if (p === null || p <= 0) return setFormError('Informe o preço.');
        addOperation.mutate({ id: inv.id, input: { kind, quantity: q, price: p, fees: f, date, accountId: account } }, done);
    }

    const amountLabel =
        mode === 'income' ? 'Valor recebido' : mode === 'buy' ? 'Valor aplicado' : 'Valor que caiu na conta';

    return (
        <form onSubmit={submit} noValidate className="rounded-2xl border border-line bg-ground p-4">
            <fieldset disabled={mutation.isPending} className="flex flex-col gap-3">
                <h3 className="font-display text-lg font-semibold">{titles[mode]}</h3>

                {mode === 'income' && incomeKinds.length > 1 && (
                    <div role="radiogroup" aria-label="Tipo de provento" className="flex gap-1.5">
                        {incomeKinds.map((k) => (
                            <button
                                key={k}
                                type="button"
                                role="radio"
                                aria-checked={incomeKind === k}
                                onClick={() => setIncomeKind(k)}
                                className={pillClass(incomeKind === k)}
                            >
                                {INCOME_KIND_LABEL[k]}
                            </button>
                        ))}
                    </div>
                )}

                {(fixed || mode === 'income') && (
                    <label className={labelClass}>
                        {amountLabel}
                        <input
                            data-autofocus
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(amount);
                                if (value !== null) setAmount(formatAmountInput(value));
                            }}
                            placeholder="0,00"
                            className={cn(inputClass, 'font-display text-[20px]')}
                        />
                        {fixed && mode === 'sell' && inv.fixedIncome && (
                            <span className="text-[13px] font-normal text-muted">
                                Líquido disponível hoje: cerca de {formatBRL(inv.fixedIncome.net)}. Informe o que o banco depositou,
                                já sem IR.
                            </span>
                        )}
                    </label>
                )}

                {!fixed && mode !== 'income' && (
                    <>
                        <div className="grid grid-cols-2 gap-2.5">
                            <label className={labelClass}>
                                Quantidade
                                <input
                                    data-autofocus
                                    inputMode="decimal"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                    placeholder={mode === 'sell' ? formatQuantity(inv.position.quantity ?? 0) : '100'}
                                    className={inputClass}
                                />
                            </label>
                            <label className={labelClass}>
                                Preço
                                <input
                                    inputMode="decimal"
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                    placeholder="0,00"
                                    className={inputClass}
                                />
                            </label>
                        </div>
                        {mode === 'sell' && (
                            <button
                                type="button"
                                onClick={() => setQuantity(formatQuantity(inv.position.quantity ?? 0))}
                                className="-mt-1 self-start text-[13px] font-medium text-brand hover:text-brand-strong"
                            >
                                Vender tudo ({formatQuantity(inv.position.quantity ?? 0)})
                            </button>
                        )}
                        <label className={labelClass}>
                            <span>Taxas <span className="font-normal text-muted">(opcional)</span></span>
                            <input inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} placeholder="0,00" className={inputClass} />
                        </label>
                    </>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                    <label className={labelClass}>
                        Data
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                    </label>
                    <label className={labelClass}>
                        {mode === 'buy' ? 'Sai da conta' : 'Entra na conta'}
                        <select value={account} onChange={(e) => setAccountId(e.target.value)} className={cn(inputClass, 'px-2')}>
                            {cash.map((a) => (
                                <option key={a.id} value={a.id}>
                                    {a.name}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                {preview && (
                    <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm">
                        <div className="flex justify-between gap-3">
                            <span className="text-muted">{preview.kind === 'buy' ? 'Total' : 'Volta para a conta'}</span>
                            <span className="font-semibold tabular-nums">{formatBRL(preview.total)}</span>
                        </div>
                        {preview.kind === 'buy' ? (
                            <div className="flex justify-between gap-3">
                                <span className="text-muted">Novo preço médio</span>
                                <span className="font-semibold tabular-nums">{formatUnitPrice(preview.averagePrice)}</span>
                            </div>
                        ) : (
                            <div className="flex justify-between gap-3">
                                <span className="text-muted">Resultado da venda</span>
                                <span className={cn('font-semibold tabular-nums', preview.result < 0 ? 'text-expense' : 'text-brand')}>
                                    {formatSignedBRL(preview.result)}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                <p className="text-[13px] text-muted">
                    {mode === 'income'
                        ? 'Entra como receita do mês na categoria Investimentos.'
                        : 'Registrado como transferência entre a conta e Investimentos.'}
                </p>

                {(formError || mutation.error) && (
                    <p role="alert" className={errorAlertClass}>
                        {formError ?? getErrorMessage(mutation.error, 'Não foi possível registrar')}
                    </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={onDone} className={secondaryButton}>
                        Cancelar
                    </button>
                    <button type="submit" className={cn(primaryButtonClass, 'h-12')}>
                        {mutation.isPending ? 'Registrando…' : 'Registrar'}
                    </button>
                </div>
            </fieldset>
        </form>
    );
}

// ─── Meta ───────────────────────────────────────────────────────────────────

function GoalLink({ inv }: { inv: Investment }) {
    const goals = useGoals(true);
    const update = useUpdateInvestment();
    const options = (goals.data ?? []).filter((g) => g.status === 'ACTIVE' || g.id === inv.goal?.id);

    return (
        <section className="rounded-2xl border border-line bg-surface p-4">
            <label className={labelClass}>
                Guardado para a meta
                <select
                    value={inv.goal?.id ?? ''}
                    disabled={update.isPending}
                    onChange={(e) => update.mutate({ id: inv.id, input: { goalId: e.target.value || null } })}
                    className={cn(inputClass, 'px-2')}
                >
                    <option value="">Nenhuma</option>
                    {options.map((g) => (
                        <option key={g.id} value={g.id}>
                            {g.name}
                        </option>
                    ))}
                </select>
                <span className="text-[13px] font-normal text-muted">
                    {inv.goal
                        ? 'A posição inteira, com rendimento, conta no guardado da meta.'
                        : 'Ligue a uma meta para o valor deste investimento contar nela.'}
                </span>
            </label>
            {update.error && (
                <p role="alert" className={cn(errorAlertClass, 'mt-2')}>
                    {getErrorMessage(update.error, 'Não foi possível trocar a meta')}
                </p>
            )}
        </section>
    );
}

// ─── Classe na carteira ideal ───────────────────────────────────────────────

/** Mesma regra do backend: BDR (AAPL34) e BDR de ETF (BIVB39) são Internacional. */
function defaultClass(inv: Investment) {
    if (inv.kind === 'REIT') return 'REIT';
    if (inv.kind === 'CRYPTO') return 'CRYPTO';
    return inv.ticker && /[a-z]3[1-59]$/i.test(inv.ticker) ? 'INTERNATIONAL' : 'STOCKS';
}

function ClassPicker({ inv }: { inv: Investment }) {
    const update = useUpdateInvestment();
    const standard = defaultClass(inv);

    return (
        <section className="rounded-2xl border border-line bg-surface p-4">
            <span id="classe-na-carteira" className="text-sm font-medium">
                Classe na carteira
            </span>
            <div role="group" aria-labelledby="classe-na-carteira" className="mt-2 flex flex-wrap gap-1.5">
                {PORTFOLIO_CLASSES.filter((c) => c !== 'FIXED_INCOME').map((c) => (
                    <button
                        key={c}
                        type="button"
                        aria-pressed={inv.portfolioClass === c}
                        disabled={update.isPending}
                        onClick={() => update.mutate({ id: inv.id, input: { portfolioClass: c } })}
                        className={cn(pillClass(inv.portfolioClass === c), 'h-11')}
                    >
                        {PORTFOLIO_CLASS_LABEL[c]}
                        {c === standard && ' (padrão)'}
                    </button>
                ))}
            </div>
            <p className="mt-2 text-[13px] text-muted">
                {inv.portfolioClass === standard
                    ? 'Em que classe este ativo conta na carteira ideal. O tipo do ativo não muda.'
                    : 'Você escolheu uma classe diferente da padrão. O tipo do ativo não muda.'}
            </p>
            {update.error && (
                <p role="alert" className={cn(errorAlertClass, 'mt-2')}>
                    {getErrorMessage(update.error, 'Não foi possível trocar a classe')}
                </p>
            )}
        </section>
    );
}

// ─── Histórico ──────────────────────────────────────────────────────────────

function History({ inv }: { inv: Investment }) {
    const fixed = inv.kind === 'FIXED_INCOME';
    const hasIncomes = Boolean(INCOME_KINDS[inv.kind]);
    const [tab, setTab] = useState<'ops' | 'incomes'>('ops');
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const removeOperation = useRemoveOperation();
    const removeIncome = useRemoveIncome();
    const error = removeOperation.error ?? removeIncome.error;

    const operations = inv.operations ?? [];
    const incomes = inv.incomes ?? [];
    const rows =
        tab === 'ops'
            ? operations.map((o) => ({
                id: o.id,
                date: o.date,
                title: o.kind === 'BUY' ? (fixed ? 'Aplicação' : 'Compra') : fixed ? 'Resgate' : 'Venda',
                sub: [
                    o.quantity && o.price && `${formatQuantity(o.quantity)} × ${formatUnitPrice(o.price)}`,
                    Number(o.fees) > 0 && `taxas ${formatBRL(o.fees)}`,
                    o.account && (o.kind === 'BUY' ? `de ${o.account.name}` : `para ${o.account.name}`),
                ]
                    .filter(Boolean)
                    .join(' · '),
                amount: o.amount,
                positive: o.kind === 'BUY',
                undo: () => removeOperation.mutate({ id: inv.id, operationId: o.id }, { onSuccess: () => setConfirmId(null) }),
            }))
            : incomes.map((i) => ({
                id: i.id,
                date: i.date,
                title: INCOME_KIND_LABEL[i.kind],
                sub: i.account ? `em ${i.account.name}` : '',
                amount: i.amount,
                positive: true,
                undo: () => removeIncome.mutate({ id: inv.id, incomeId: i.id }, { onSuccess: () => setConfirmId(null) }),
            }));

    return (
        <section className="rounded-2xl border border-line bg-surface px-4 pt-3 pb-2">
            <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Histórico</h3>
                {hasIncomes && (
                    <div role="tablist" aria-label="Histórico" className="flex gap-1 rounded-full bg-segment p-1">
                        {(['ops', 'incomes'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                role="tab"
                                aria-selected={tab === t}
                                onClick={() => {
                                    setTab(t);
                                    setConfirmId(null);
                                }}
                                className={cn(
                                    'h-8 rounded-full px-3 text-[13px] font-semibold',
                                    tab === t ? 'bg-forest text-lime' : 'text-muted hover:text-ink',
                                )}
                            >
                                {t === 'ops' ? 'Operações' : `Proventos${incomes.length ? ` (${incomes.length})` : ''}`}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {rows.length === 0 && (
                <p className="py-4 text-center text-sm text-muted">
                    {tab === 'ops' ? 'Nenhuma operação.' : 'Nenhum provento registrado.'}
                </p>
            )}
            <ul className="mt-1 text-[15px]">
                {rows.map((r) => (
                    <li key={r.id} className="border-t border-divider py-2.5 first:border-t-0">
                        <div className="flex items-center gap-3">
                            <span className="w-11 shrink-0 text-sm text-muted tabular-nums">{formatDayMonth(r.date)}</span>
                            <span className="min-w-0 flex-1">
                                {r.title}
                                {r.sub && <span className="block truncate text-[13px] text-muted">{r.sub}</span>}
                            </span>
                            <span className="font-medium whitespace-nowrap tabular-nums">{formatBRL(r.amount)}</span>
                        </div>
                        {confirmId === r.id ? (
                            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-2.5 text-sm text-danger-ink">
                                <span className="flex-1">
                                    {tab === 'ops' ? 'Desfazer? A transferência é apagada junto.' : 'Desfazer? A receita é apagada junto.'}
                                </span>
                                <button type="button" onClick={() => setConfirmId(null)} className="h-9 rounded-lg px-3 hover:bg-surface/60">
                                    Cancelar
                                </button>
                                <button type="button" onClick={r.undo} className="h-9 rounded-lg bg-expense px-3 font-semibold text-white">
                                    Desfazer
                                </button>
                            </div>
                        ) : (
                            !inv.archived && (
                                <button
                                    type="button"
                                    onClick={() => setConfirmId(r.id)}
                                    className="mt-0.5 ml-14 text-[13px] font-medium text-muted hover:text-expense"
                                >
                                    Desfazer
                                </button>
                            )
                        )}
                    </li>
                ))}
            </ul>
            {error && (
                <p role="alert" className={cn(errorAlertClass, 'mb-2')}>
                    {getErrorMessage(error, 'Não foi possível desfazer')}
                </p>
            )}
        </section>
    );
}

// ─── Arquivar e excluir ────────────────────────────────────────────────────

function Danger({ inv, onDeleted }: { inv: Investment; onDeleted: () => void }) {
    const update = useUpdateInvestment();
    const remove = useDeleteInvestment();
    const [confirm, setConfirm] = useState(false);
    const empty =
        inv.kind === 'FIXED_INCOME' ? Number(inv.position.invested) === 0 : Number(inv.position.quantity ?? 0) === 0;

    return (
        <div className="flex flex-col gap-2">
            {(empty || inv.archived) && (
                <button
                    type="button"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ id: inv.id, input: { archived: !inv.archived } })}
                    className={secondaryButton}
                >
                    {inv.archived ? 'Reativar investimento' : 'Arquivar (já foi todo vendido ou resgatado)'}
                </button>
            )}
            {confirm ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                    <span className="flex-1">
                        Excluir {assetTitle(inv)}? Todas as compras, vendas e proventos são desfeitos: o dinheiro volta para as contas
                        de origem e as receitas somem.
                    </span>
                    <button type="button" onClick={() => setConfirm(false)} className="h-10 rounded-lg px-3 hover:bg-surface/60">
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => remove.mutate(inv.id, { onSuccess: onDeleted })}
                        className="h-10 rounded-lg bg-expense px-3 font-semibold text-white"
                    >
                        {remove.isPending ? 'Excluindo…' : 'Excluir'}
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setConfirm(true)}
                    className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                >
                    Excluir investimento
                </button>
            )}
            {(update.error || remove.error) && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(update.error ?? remove.error, 'Não foi possível concluir')}
                </p>
            )}
        </div>
    );
}