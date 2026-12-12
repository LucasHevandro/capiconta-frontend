export type InvestmentKind = 'FIXED_INCOME' | 'STOCK' | 'REIT' | 'ETF' | 'CRYPTO';
export type FixedIncomeIndexer = 'CDI' | 'IPCA' | 'PREFIXED';
export type InvestmentOperationKind = 'BUY' | 'SELL';
export type InvestmentIncomeKind = 'DIVIDEND' | 'JCP' | 'REIT_INCOME';
export type PerformancePeriod = '6M' | '12M' | 'ALL';
/** Classe da carteira ideal: vem do tipo do ativo, ou da escolha da pessoa */
export type PortfolioClass = 'FIXED_INCOME' | 'STOCKS' | 'REIT' | 'INTERNATIONAL' | 'CRYPTO';

/** Ordem fixa das telas e da alocação (a cor de cada tipo segue essa ordem). */
export const INVESTMENT_KINDS: InvestmentKind[] = ['FIXED_INCOME', 'STOCK', 'REIT', 'ETF', 'CRYPTO'];

export const INVESTMENT_KIND_LABEL: Record<InvestmentKind, string> = {
    FIXED_INCOME: 'Renda fixa',
    STOCK: 'Ações',
    REIT: 'FIIs',
    ETF: 'ETFs',
    CRYPTO: 'Cripto',
};

export const PORTFOLIO_CLASSES: PortfolioClass[] = ['FIXED_INCOME', 'STOCKS', 'REIT', 'INTERNATIONAL', 'CRYPTO'];

export const PORTFOLIO_CLASS_LABEL: Record<PortfolioClass, string> = {
    FIXED_INCOME: 'Renda fixa',
    STOCKS: 'Ações',
    REIT: 'Fundos imobiliários',
    INTERNATIONAL: 'Internacional',
    CRYPTO: 'Criptomoedas',
};

export const INCOME_KIND_LABEL: Record<InvestmentIncomeKind, string> = {
    DIVIDEND: 'Dividendo',
    JCP: 'JCP',
    REIT_INCOME: 'Rendimento',
};

/** Valores em texto ("1234.50"), como o resto da API. */
export interface InvestmentPosition {
    quantity: string | null;
    averagePrice: string | null;
    invested: string;
    /** Valor de hoje; null em bolsa/cripto ainda sem cotação */
    value: string | null;
    gain: string | null;
    realized: string | null;
    /** Proventos recebidos desde sempre */
    incomes: string;
}

export interface FixedIncomeValue {
    gross: string;
    gain: string;
    iof: string;
    ir: string;
    net: string;
    /** Alíquota de IR de hoje; null se as aplicações estão em faixas diferentes */
    irRate: number | null;
    nextIrDrop: { date: string; rate: number } | null;
    /** CDI: último dia publicado; IPCA: último mês (AAAA-MM) */
    ratesUntil: string | null;
}

export interface InvestmentQuote {
    price: string;
    quotedAt: string;
    name: string | null;
}

export interface InvestmentOperation {
    id: string;
    kind: InvestmentOperationKind;
    date: string;
    quantity: string | null;
    price: string | null;
    fees: string;
    amount: string;
    /** De onde saiu (compra) ou para onde voltou (venda) */
    account: { id: string; name: string } | null;
}

export interface InvestmentIncome {
    id: string;
    kind: InvestmentIncomeKind;
    date: string;
    amount: string;
    account: { id: string; name: string } | null;
}

export interface Investment {
    id: string;
    kind: InvestmentKind;
    name: string;
    ticker: string | null;
    issuer: string | null;
    indexer: FixedIncomeIndexer | null;
    rate: string | null;
    maturityDate: string | null;
    taxExempt: boolean;
    /** Classe em que o ativo conta na carteira ideal */
    portfolioClass: PortfolioClass;
    goal: { id: string; name: string } | null;
    archived: boolean;
    notes: string | null;
    position: InvestmentPosition;
    quote: InvestmentQuote | null;
    fixedIncome: FixedIncomeValue | null;
    firstDate: string | null;
    createdAt: string;
    /** Só no detalhe */
    operations?: InvestmentOperation[];
    incomes?: InvestmentIncome[];
}

export interface PortfolioSummary {
    value: string;
    invested: string;
    gain: string;
    gainPercent: number | null;
    /** Quantos ativos ainda sem cotação (entram pelo custo) */
    withoutQuote: number;
    allocation: { kind: InvestmentKind; value: string; percent: number }[];
    /** As cinco classes, sempre na mesma ordem; target null = sem carteira ideal */
    classes: { class: PortfolioClass; value: string; percent: number; target: number | null }[];
    incomes: {
        total12Months: string;
        monthlyAverage: string;
        byMonth: { month: string; total: string }[];
        thisMonth: {
            id: string;
            kind: InvestmentIncomeKind;
            date: string;
            amount: string;
            investment: { id: string; name: string; ticker: string | null; kind: InvestmentKind };
        }[];
    };
}

export interface PortfolioPerformance {
    /** Primeira foto da carteira no período; null se ainda não há fotos */
    since: string | null;
    points: { date: string; portfolio: number; cdi: number }[];
    portfolioReturn: number | null;
    cdiReturn: number | null;
    percentOfCdi: number | null;
    month: { gain: string; percent: number; since: string } | null;
}

export interface InvestmentLookup {
    symbol: string;
    name: string | null;
    price: string;
    quotedAt: string;
}

export interface Coin {
    id: string;
    name: string;
    symbol: string;
}

interface OperationValues {
    accountId: string;
    date?: string;
    /** Renda fixa */
    amount?: number;
    /** Bolsa e cripto */
    quantity?: number;
    price?: number;
    fees?: number;
}

export interface CreateInvestmentInput extends OperationValues {
    kind: InvestmentKind;
    name: string;
    ticker?: string | null;
    issuer?: string | null;
    indexer?: FixedIncomeIndexer;
    rate?: number;
    maturityDate?: string | null;
    taxExempt?: boolean;
    goalId?: string | null;
    notes?: string | null;
}

export interface UpdateInvestmentInput {
    name?: string;
    issuer?: string | null;
    indexer?: FixedIncomeIndexer;
    rate?: number;
    maturityDate?: string | null;
    taxExempt?: boolean;
    goalId?: string | null;
    notes?: string | null;
    archived?: boolean;
    /** null volta para a classe padrão do tipo */
    portfolioClass?: PortfolioClass | null;
}

/** Carteira ideal inteira: soma 100; lista vazia apaga */
export interface PortfolioTargetsInput {
    targets: { class: PortfolioClass; percent: number }[];
}

export interface OperationInput extends OperationValues {
    kind: InvestmentOperationKind;
}

export interface IncomeInput {
    kind: InvestmentIncomeKind;
    amount: number;
    date?: string;
    accountId: string;
}

/** Taxas de referência dos simuladores */
export interface InvestmentRates {
    /** CDI do último dia publicado, anualizado; null se o Banco Central estiver fora */
    cdi: { date: string; annual: string } | null;
    /** 0,5% ao mês (+ TR, que fica de fora) */
    poupanca: { monthly: string; annual: string; plusTr: boolean };
}
