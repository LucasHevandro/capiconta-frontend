import type {
    Coin,
    CreateInvestmentInput,
    IncomeInput,
    Investment,
    InvestmentKind,
    InvestmentLookup,
    InvestmentRates,
    OperationInput,
    PerformancePeriod,
    PortfolioPerformance,
    PortfolioSummary,
    PortfolioTargetsInput,
    UpdateInvestmentInput,
} from './investment.types';

export interface IInvestmentRepository {
    list(includeArchived?: boolean): Promise<Investment[]>;
    get(id: string): Promise<Investment>;
    summary(): Promise<PortfolioSummary>;
    performance(period: PerformancePeriod): Promise<PortfolioPerformance>;
    lookup(kind: Exclude<InvestmentKind, 'FIXED_INCOME'>, code: string): Promise<InvestmentLookup>;
    coins(): Promise<Coin[]>;
    rates(): Promise<InvestmentRates>;
    create(input: CreateInvestmentInput): Promise<Investment>;
    update(id: string, input: UpdateInvestmentInput): Promise<Investment>;
    updateTargets(input: PortfolioTargetsInput): Promise<PortfolioTargetsInput>;
    remove(id: string): Promise<void>;
    addOperation(id: string, input: OperationInput): Promise<Investment>;
    removeOperation(id: string, operationId: string): Promise<Investment>;
    addIncome(id: string, input: IncomeInput): Promise<Investment>;
    removeIncome(id: string, incomeId: string): Promise<Investment>;
}