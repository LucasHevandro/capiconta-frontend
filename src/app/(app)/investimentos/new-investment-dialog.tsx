'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useGoals } from '@/hooks/goals/use-goals';
import { useCoins, useCreateInvestment, useInvestmentLookup } from '@/hooks/investments/use-investments';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatAmountInput, formatBRL, parseBRL, todayISO } from '@/lib/format';
import { formatUnitPrice, parseDecimal } from '@/lib/investments';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { CreateInvestmentInput, FixedIncomeIndexer, InvestmentKind } from '@/core/domain/investment/investment.types';
import { cashAccountsOf, pillClass as pill } from './shared';

type Group = 'FIXED' | 'MARKET' | 'CRYPTO';
type MarketKind = 'STOCK' | 'REIT' | 'ETF';

const GROUPS: { value: Group; label: string }[] = [
    { value: 'FIXED', label: 'Renda fixa' },
    { value: 'MARKET', label: 'Bolsa' },
    { value: 'CRYPTO', label: 'Cripto' },
];

const MARKET_KINDS: { value: MarketKind; label: string; unit: string }[] = [
    { value: 'STOCK', label: 'Ação', unit: 'ação' },
    { value: 'REIT', label: 'FII', unit: 'cota' },
    { value: 'ETF', label: 'ETF', unit: 'cota' },
];

/** Tipos de título: só ajudam a preencher o nome e a isenção. */
const FIXED_TYPES: { value: string; exempt: boolean }[] = [
    { value: 'CDB', exempt: false },
    { value: 'LCI', exempt: true },
    { value: 'LCA', exempt: true },
    { value: 'Tesouro Direto', exempt: false },
    { value: 'Debênture', exempt: false },
    { value: 'CRI', exempt: true },
    { value: 'CRA', exempt: true },
    { value: 'Outro', exempt: false },
];

const INDEXERS: { value: FixedIncomeIndexer; label: string; suffix: string; hint: string; placeholder: string }[] = [
    { value: 'CDI', label: '% do CDI', suffix: '% do CDI', hint: 'Atualizado todo dia com o CDI do Banco Central.', placeholder: '110' },
    { value: 'IPCA', label: 'IPCA +', suffix: '% a.a. + IPCA', hint: 'Atualizado todo mês com o IPCA do Banco Central (estimativa).', placeholder: '6,80' },
    { value: 'PREFIXED', label: 'Prefixado', suffix: '% a.a.', hint: 'Taxa fixa, conhecida desde a aplicação.', placeholder: '13,50' },
];

interface Props {
    onClose: () => void;
}

export function NewInvestmentDialog({ onClose }: Props) {
    const [group, setGroup] = useState<Group>('FIXED');
    const [formError, setFormError] = useState<string | null>(null);

    // Renda fixa
    const [fixedType, setFixedType] = useState('CDB');
    const [issuer, setIssuer] = useState('');
    const [name, setName] = useState('');
    const [nameTouched, setNameTouched] = useState(false);
    const [indexer, setIndexer] = useState<FixedIncomeIndexer>('CDI');
    const [rate, setRate] = useState('');
    const [maturity, setMaturity] = useState('');
    const [taxExempt, setTaxExempt] = useState(false);
    const [amount, setAmount] = useState('');

    // Bolsa
    const [marketKind, setMarketKind] = useState<MarketKind>('STOCK');
    const [ticker, setTicker] = useState('');
    const [quantity, setQuantity] = useState('');
    const [price, setPrice] = useState('');
    const [fees, setFees] = useState('');

    // Cripto
    const [coin, setCoin] = useState('bitcoin');
    const [paid, setPaid] = useState('');

    // Comum
    const [date, setDate] = useState(todayISO());
    const [accountId, setAccountId] = useState('');
    const [goalId, setGoalId] = useState('');

    const accounts = useAccounts();
    const goals = useGoals();
    const coins = useCoins();
    const create = useCreateInvestment();

    const cashAccounts = cashAccountsOf(accounts.data);
    const activeGoals = (goals.data ?? []).filter((g) => g.status === 'ACTIVE');
    const selectedAccount = accountId || cashAccounts[0]?.id || '';

    const code = useDebouncedValue(ticker.trim().toUpperCase(), 450);
    // Códigos da B3 têm pelo menos 5 caracteres (ITSA4): antes disso não vale buscar
    const marketLookup = useInvestmentLookup(marketKind, group === 'MARKET' && code.length >= 5 ? code : '');
    const cryptoLookup = useInvestmentLookup('CRYPTO', group === 'CRYPTO' ? coin : '');

    // Nome sugerido da renda fixa: "CDB Banco Inter" até a pessoa mexer no nome
    const suggestedName = [fixedType === 'Outro' ? '' : fixedType, issuer.trim()].filter(Boolean).join(' ');
    const fixedName = nameTouched ? name : suggestedName;

    const total = useMemo(() => {
        if (group === 'FIXED') return parseBRL(amount);
        if (group === 'CRYPTO') return parseBRL(paid);
        const q = parseDecimal(quantity);
        const p = parseDecimal(price);
        if (q === null || p === null) return null;
        return Math.round((q * p + (parseBRL(fees) ?? 0)) * 100) / 100;
    }, [group, amount, paid, quantity, price, fees]);

    const indexerInfo = INDEXERS.find((i) => i.value === indexer)!;
    const unit = MARKET_KINDS.find((k) => k.value === marketKind)!.unit;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!selectedAccount) return setFormError('Cadastre uma conta antes: o dinheiro sai de uma conta.');
        const base = { accountId: selectedAccount, date, goalId: goalId || null };
        let input: CreateInvestmentInput;

        if (group === 'FIXED') {
            const rateValue = parseDecimal(rate, 4);
            const value = parseBRL(amount);
            if (!fixedName.trim()) return setFormError('Dê um nome para o investimento.');
            if (rateValue === null || rateValue <= 0) return setFormError('Informe a taxa.');
            if (value === null || value <= 0) return setFormError('Informe o valor aplicado.');
            input = {
                ...base,
                kind: 'FIXED_INCOME',
                name: fixedName.trim(),
                issuer: issuer.trim() || null,
                indexer,
                rate: rateValue,
                maturityDate: maturity || null,
                taxExempt,
                amount: value,
            };
        } else if (group === 'MARKET') {
            const q = parseDecimal(quantity);
            const p = parseDecimal(price);
            if (!ticker.trim()) return setFormError('Informe o código (ex.: ITSA4).');
            if (q === null || q <= 0) return setFormError('Informe a quantidade.');
            if (p === null || p <= 0) return setFormError('Informe o preço.');
            input = {
                ...base,
                kind: marketKind,
                name: marketLookup.data?.name ?? ticker.trim().toUpperCase(),
                ticker: ticker.trim(),
                quantity: q,
                price: p,
                fees: parseBRL(fees) ?? 0,
            };
        } else {
            const q = parseDecimal(quantity);
            const value = parseBRL(paid);
            if (q === null || q <= 0) return setFormError('Informe a quantidade.');
            if (value === null || value <= 0) return setFormError('Informe quanto pagou.');
            const coinInfo = coins.data?.find((c) => c.id === coin);
            input = {
                ...base,
                kind: 'CRYPTO' as InvestmentKind,
                name: coinInfo?.name ?? coin,
                ticker: coin,
                quantity: q,
                // O backend recebe preço unitário; 8 casas mantêm o total nos centavos
                price: Math.round((value / q) * 1e8) / 1e8,
            };
        }

        setFormError(null);
        create.mutate(input, { onSuccess: onClose });
    }

    return (
        <Dialog open title="Novo investimento" onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={create.isPending} className="flex flex-col gap-3.5">
                    <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-3 gap-1 rounded-xl bg-segment p-1">
                        {GROUPS.map((g) => (
                            <button
                                key={g.value}
                                type="button"
                                role="radio"
                                aria-checked={group === g.value}
                                onClick={() => {
                                    setGroup(g.value);
                                    setFormError(null);
                                }}
                                className={cn(
                                    'h-10 rounded-lg text-sm font-semibold',
                                    group === g.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
                                )}
                            >
                                {g.label}
                            </button>
                        ))}
                    </div>

                    {group === 'FIXED' && (
                        <>
                            <div className="grid grid-cols-2 gap-2.5">
                                <label className={labelClass}>
                                    Tipo
                                    <select
                                        value={fixedType}
                                        onChange={(e) => {
                                            setFixedType(e.target.value);
                                            setTaxExempt(FIXED_TYPES.find((t) => t.value === e.target.value)?.exempt ?? false);
                                        }}
                                        className={cn(inputClass, 'px-2')}
                                    >
                                        {FIXED_TYPES.map((t) => (
                                            <option key={t.value}>{t.value}</option>
                                        ))}
                                    </select>
                                </label>
                                <label className={labelClass}>
                                    Emissor
                                    <input
                                        value={issuer}
                                        onChange={(e) => setIssuer(e.target.value)}
                                        placeholder="Banco Inter"
                                        maxLength={60}
                                        className={inputClass}
                                    />
                                </label>
                            </div>
                            <label className={labelClass}>
                                Nome
                                <input
                                    value={fixedName}
                                    onChange={(e) => {
                                        setNameTouched(true);
                                        setName(e.target.value);
                                    }}
                                    placeholder="CDB Banco Inter"
                                    maxLength={60}
                                    className={inputClass}
                                />
                            </label>

                            <div className={labelClass}>
                                <span id="indexer-label">Rentabilidade</span>
                                <div role="radiogroup" aria-labelledby="indexer-label" className="flex flex-wrap gap-1.5">
                                    {INDEXERS.map((i) => (
                                        <button
                                            key={i.value}
                                            type="button"
                                            role="radio"
                                            aria-checked={indexer === i.value}
                                            onClick={() => setIndexer(i.value)}
                                            className={pill(indexer === i.value)}
                                        >
                                            {i.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="relative">
                                    <input
                                        aria-label="Taxa"
                                        inputMode="decimal"
                                        value={rate}
                                        onChange={(e) => setRate(e.target.value)}
                                        placeholder={indexerInfo.placeholder}
                                        className={cn(inputClass, 'pr-32')}
                                    />
                                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm font-normal text-muted">
                                        {indexerInfo.suffix}
                                    </span>
                                </div>
                                <span className="text-[13px] font-normal text-muted">{indexerInfo.hint}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                                <label className={labelClass}>
                                    Aplicação
                                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                                </label>
                                <label className={labelClass}>
                                    <span>Vencimento <span className="font-normal text-muted">(opcional)</span></span>
                                    <input type="date" value={maturity} onChange={(e) => setMaturity(e.target.value)} className={inputClass} />
                                </label>
                            </div>

                            <label className={labelClass}>
                                Valor aplicado
                                <input
                                    inputMode="decimal"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    onBlur={() => {
                                        const value = parseBRL(amount);
                                        if (value !== null) setAmount(formatAmountInput(value));
                                    }}
                                    placeholder="0,00"
                                    className={cn(inputClass, 'h-14 font-display text-[24px]')}
                                />
                            </label>

                            <label className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium">
                                <span>
                                    Isento de IR
                                    <span className="block text-[13px] font-normal text-muted">LCI, LCA, CRI, CRA e debêntures incentivadas</span>
                                </span>
                                <input
                                    type="checkbox"
                                    checked={taxExempt}
                                    onChange={(e) => setTaxExempt(e.target.checked)}
                                    className="size-5 shrink-0 accent-[var(--brand)]"
                                />
                            </label>
                        </>
                    )}

                    {group === 'MARKET' && (
                        <>
                            <div role="radiogroup" aria-label="Tipo de ativo" className="flex gap-1.5">
                                {MARKET_KINDS.map((k) => (
                                    <button
                                        key={k.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={marketKind === k.value}
                                        onClick={() => setMarketKind(k.value)}
                                        className={pill(marketKind === k.value)}
                                    >
                                        {k.label}
                                    </button>
                                ))}
                            </div>
                            <label className={labelClass}>
                                Código
                                <input
                                    data-autofocus
                                    value={ticker}
                                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                                    placeholder={marketKind === 'STOCK' ? 'ITSA4' : marketKind === 'REIT' ? 'MXRF11' : 'IVVB11'}
                                    maxLength={12}
                                    autoCapitalize="characters"
                                    autoComplete="off"
                                    className={cn(inputClass, 'uppercase')}
                                />
                            </label>
                            <LookupHint
                                loading={code.length >= 5 && marketLookup.isFetching}
                                error={code.length >= 5 ? marketLookup.error : null}
                                found={
                                    marketLookup.data
                                        ? {
                                            title: marketLookup.data.symbol,
                                            subtitle: marketLookup.data.name,
                                            price: marketLookup.data.price,
                                            quotedAt: marketLookup.data.quotedAt,
                                        }
                                        : null
                                }
                                onUsePrice={(p) => setPrice(p.replace('.', ','))}
                            />
                            <div className="grid grid-cols-2 gap-2.5">
                                <label className={labelClass}>
                                    Quantidade
                                    <input
                                        inputMode="decimal"
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value)}
                                        placeholder="100"
                                        className={inputClass}
                                    />
                                </label>
                                <label className={labelClass}>
                                    Preço por {unit}
                                    <input
                                        inputMode="decimal"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        placeholder="0,00"
                                        className={inputClass}
                                    />
                                </label>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                <label className={labelClass}>
                                    Data da compra
                                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                                </label>
                                <label className={labelClass}>
                                    <span>Taxas <span className="font-normal text-muted">(opcional)</span></span>
                                    <input
                                        inputMode="decimal"
                                        value={fees}
                                        onChange={(e) => setFees(e.target.value)}
                                        placeholder="0,00"
                                        className={inputClass}
                                    />
                                </label>
                            </div>
                        </>
                    )}

                    {group === 'CRYPTO' && (
                        <>
                            <label className={labelClass}>
                                Moeda
                                <select value={coin} onChange={(e) => setCoin(e.target.value)} className={cn(inputClass, 'px-2')}>
                                    {(coins.data ?? [{ id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' }]).map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} ({c.symbol})
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <LookupHint
                                loading={cryptoLookup.isFetching}
                                error={cryptoLookup.error}
                                found={
                                    cryptoLookup.data
                                        ? { title: 'Cotação agora', subtitle: 'CoinGecko', price: cryptoLookup.data.price, quotedAt: cryptoLookup.data.quotedAt }
                                        : null
                                }
                            />
                            <div className="grid grid-cols-2 gap-2.5">
                                <label className={labelClass}>
                                    Quantidade
                                    <input
                                        inputMode="decimal"
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value)}
                                        placeholder="0,001"
                                        className={inputClass}
                                    />
                                </label>
                                <label className={labelClass}>
                                    Valor pago
                                    <input
                                        inputMode="decimal"
                                        value={paid}
                                        onChange={(e) => setPaid(e.target.value)}
                                        onBlur={() => {
                                            const value = parseBRL(paid);
                                            if (value !== null) setPaid(formatAmountInput(value));
                                        }}
                                        placeholder="0,00"
                                        className={inputClass}
                                    />
                                </label>
                            </div>
                            <label className={labelClass}>
                                Data
                                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                            </label>
                        </>
                    )}

                    <div className="flex flex-col gap-3.5 border-t border-divider pt-3.5">
                        <label className={labelClass}>
                            Sai da conta
                            <select
                                value={selectedAccount}
                                onChange={(e) => setAccountId(e.target.value)}
                                className={cn(inputClass, 'px-2')}
                            >
                                {cashAccounts.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name} · {formatBRL(a.balance)}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className={labelClass}>
                            <span>Guardar para uma meta <span className="font-normal text-muted">(opcional)</span></span>
                            <select value={goalId} onChange={(e) => setGoalId(e.target.value)} className={cn(inputClass, 'px-2')}>
                                <option value="">Nenhuma</option>
                                {activeGoals.map((g) => (
                                    <option key={g.id} value={g.id}>
                                        {g.name}
                                    </option>
                                ))}
                            </select>
                            {goalId && (
                                <span className="text-[13px] font-normal text-muted">
                                    A posição inteira, com rendimento, conta no guardado da meta.
                                </span>
                            )}
                        </label>
                    </div>

                    <div className="rounded-2xl bg-forest px-4 py-3.5 text-white">
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm text-forest-muted">Total</span>
                            <span className="font-display text-[24px] font-semibold tabular-nums">
                                {total !== null && total > 0 ? formatBRL(total) : 'R$ 0,00'}
                            </span>
                        </div>
                        <p className="mt-1 text-[13px] text-forest-muted">
                            Registrado como transferência para a conta Investimentos: não entra nas despesas do mês.
                        </p>
                    </div>

                    {(formError || create.error) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(create.error, 'Não foi possível cadastrar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {create.isPending ? 'Registrando…' : 'Registrar investimento'}
                    </button>
                </fieldset>
            </form>
        </Dialog>
    );
}

function LookupHint({
    loading,
    error,
    found,
    onUsePrice,
}: {
    loading: boolean;
    error: unknown;
    found: { title: string; subtitle: string | null; price: string; quotedAt: string } | null;
    onUsePrice?: (price: string) => void;
}) {
    if (loading && !found) return <p className="-mt-1.5 text-[13px] text-muted">Buscando cotação…</p>;
    if (error) {
        return (
            <p className="-mt-1.5 text-[13px] text-muted" role="status">
                {getErrorMessage(error, 'Não foi possível buscar a cotação agora.')}
            </p>
        );
    }
    if (!found) return null;
    const when = new Date(found.quotedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return (
        <div className="-mt-1 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm" role="status">
            <span className="min-w-0">
                <span className="font-semibold">{found.title}</span>
                {found.subtitle && <span className="text-muted"> · {found.subtitle}</span>}
                <span className="block text-[13px] text-muted">
                    {formatUnitPrice(found.price)} em {when}
                </span>
            </span>
            {onUsePrice && (
                <button
                    type="button"
                    onClick={() => onUsePrice(found.price)}
                    className="h-9 shrink-0 rounded-lg px-2.5 font-medium text-brand hover:bg-brand-soft"
                >
                    Usar preço
                </button>
            )}
        </div>
    );
}