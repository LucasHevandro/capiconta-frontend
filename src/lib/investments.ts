import { formatBRL } from './format';
import type { FixedIncomeIndexer, Investment, InvestmentKind } from '@/core/domain/investment/investment.types';

const MINUS = '\u2212';

/** 1.07 → "+1,07%"; −4.8 → "−4,80%"; signed=false tira o "+". */
export function formatPercent(value: number, { signed = true, digits = 2 } = {}): string {
    const text = Math.abs(value).toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    if (value < 0 && text !== (0).toLocaleString('pt-BR', { minimumFractionDigits: digits })) return `${MINUS}${text}%`;
    return `${signed && value > 0 ? '+' : ''}${text}%`;
}

/** "1234.5" → "+R$ 1.234,50" (com sinal sempre; negativo já vem com o menos do formatBRL). */
export function formatSignedBRL(value: string | number): string {
    const n = Number(value);
    return n > 0 ? `+${formatBRL(n)}` : formatBRL(n);
}

/** Quantidade da API ("0.0042", "400") no jeito brasileiro: "0,0042", "400". */
export function formatQuantity(value: string | number): string {
    return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
}

/** Preço unitário: centavos sempre; mais casas só quando o preço é pequeno (cripto barata). */
export function formatUnitPrice(value: string | number): string {
    const n = Number(value);
    if (n >= 1) return formatBRL(n);
    return `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
}

/** "2028-02-10" → "10/02/2028" */
export function formatDateBR(date: string): string {
    const [y, m, d] = date.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
}

/** Rentabilidade contratada da renda fixa: "110% do CDI", "IPCA + 6,8%", "13,5% a.a." */
export function rateLabel(indexer: FixedIncomeIndexer | null, rate: string | null): string {
    if (!indexer || rate === null) return '';
    const r = Number(rate).toLocaleString('pt-BR', { maximumFractionDigits: 4 });
    if (indexer === 'CDI') return `${r}% do CDI`;
    if (indexer === 'IPCA') return `IPCA + ${r}%`;
    return `${r}% a.a.`;
}

export function unitLabel(kind: InvestmentKind, quantity: number): string {
    const one = quantity === 1;
    if (kind === 'STOCK') return one ? 'ação' : 'ações';
    if (kind === 'CRYPTO') return '';
    return one ? 'cota' : 'cotas';
}

const isMarket = (kind: InvestmentKind) => kind !== 'FIXED_INCOME';

/** Sigla das moedas mais comuns (o código guardado é o id da CoinGecko). */
const COIN_SYMBOL: Record<string, string> = {
    bitcoin: 'BTC',
    ethereum: 'ETH',
    solana: 'SOL',
    ripple: 'XRP',
    binancecoin: 'BNB',
    cardano: 'ADA',
    dogecoin: 'DOGE',
    tether: 'USDT',
    'usd-coin': 'USDC',
};

/** Nome curto do ativo nas listas: código na bolsa, nome na renda fixa e cripto. */
export function assetTitle(investment: Pick<Investment, 'kind' | 'name' | 'ticker'>): string {
    if (investment.kind === 'CRYPTO' || !investment.ticker) return investment.name;
    return investment.ticker.toUpperCase();
}

/** Linha de baixo do ativo na lista. */
export function assetSubtitle(investment: Investment): string {
    if (!isMarket(investment.kind)) {
        const parts = [rateLabel(investment.indexer, investment.rate)];
        if (investment.taxExempt) parts.push('isento de IR');
        if (investment.maturityDate) parts.push(`vence ${formatDateBR(investment.maturityDate)}`);
        return parts.filter(Boolean).join(' · ');
    }
    const quantity = Number(investment.position.quantity ?? 0);
    const unit = unitLabel(investment.kind, quantity);
    const amount = investment.kind === 'CRYPTO'
        ? `${formatQuantity(quantity)} ${COIN_SYMBOL[investment.ticker ?? ''] ?? ''}`.trim()
        : `${formatQuantity(quantity)} ${unit}`.trim();
    const price = investment.quote ? formatUnitPrice(investment.quote.price) : 'sem cotação ainda';
    return `${amount} · ${price}`;
}

/** Valor de hoje; sem cotação, o custo (e marca que é estimado). */
export function currentValue(investment: Investment): { value: number; estimated: boolean } {
    if (investment.position.value !== null) return { value: Number(investment.position.value), estimated: false };
    return { value: Number(investment.position.invested), estimated: true };
}

/** Resultado em % sobre o custo; null sem cotação ou sem custo. */
export function resultPercent(investment: Investment): number | null {
    const invested = Number(investment.position.invested);
    if (investment.position.value === null || invested <= 0) return null;
    return ((Number(investment.position.value) - invested) / invested) * 100;
}

/**
 * Número digitado com mais casas (quantidade de cripto, preço de ação): "0,0042", "1.400",
 * "10,45", "0.0042". Vírgula é decimal; ponto sozinho com 3 dígitos depois é milhar.
 */
export function parseDecimal(input: string, maxDecimals = 8): number | null {
    let s = input.replace(/[R$\s]/g, '');
    if (!s) return null;
    if (s.includes(',')) {
        s = s.replace(/\./g, '').replace(',', '.');
    } else if ((s.match(/\./g) ?? []).length > 1 || /^\d{1,3}\.\d{3}$/.test(s)) {
        s = s.replace(/\./g, '');
    }
    if (!/^\d*\.?\d*$/.test(s) || s === '.') return null;
    const value = Number(s);
    if (!Number.isFinite(value)) return null;
    const factor = 10 ** maxDecimals;
    return Math.round(value * factor) / factor;
}

/** Resultado contando os proventos recebidos: (valor − custo + proventos) / custo, em %. */
export function resultWithIncomes(investment: Investment): number | null {
    const invested = Number(investment.position.invested);
    if (investment.position.value === null || invested <= 0) return null;
    const gain = Number(investment.position.value) - invested + Number(investment.position.incomes);
    return (gain / invested) * 100;
}

/** Prévia de uma compra: novo preço médio (com as taxas, como o backend calcula). */
export function previewBuy(position: { quantity: string | null; invested: string }, quantity: number, price: number, fees = 0) {
    const heldQty = Number(position.quantity ?? 0);
    const cost = Number(position.invested) + quantity * price + fees;
    const totalQty = heldQty + quantity;
    return { total: Math.round((quantity * price + fees) * 100) / 100, averagePrice: totalQty > 0 ? cost / totalQty : 0 };
}

/** Prévia de uma venda: o que volta para a conta e o resultado pelo preço médio. */
export function previewSell(position: { averagePrice: string | null }, quantity: number, price: number, fees = 0) {
    const total = Math.round((quantity * price - fees) * 100) / 100;
    const average = Number(position.averagePrice ?? 0);
    return { total, result: Math.round((total - quantity * average) * 100) / 100 };
}

