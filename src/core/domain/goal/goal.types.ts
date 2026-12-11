export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type GoalContributionKind = 'DEPOSIT' | 'WITHDRAW';

export interface GoalContribution {
    id: string;
    kind: GoalContributionKind;
    amount: string;
    date: string;
    note: string | null;
    /** Transferência gerada (meta com conta ligada) */
    transactionId: string | null;
    /** De onde veio (guardar) ou para onde voltou (retirar) */
    otherAccount: { id: string; name: string } | null;
}

/** Investimento ligado à meta: a posição inteira conta no guardado. */
export interface GoalInvestment {
    id: string;
    name: string;
    kind: 'FIXED_INCOME' | 'STOCK' | 'REIT' | 'ETF' | 'CRYPTO';
    value: string;
}

export interface Goal {
    id: string;
    name: string;
    targetAmount: string;
    targetDate: string | null;
    color: string | null;
    status: GoalStatus;
    completedAt: string | null;
    notes: string | null;
    /** Conta onde o dinheiro fica guardado */
    account: { id: string; name: string } | null;
    saved: string;
    remaining: string;
    percent: number;
    reached: boolean;
    /** Média líquida guardada por mês (últimos até 3 meses) */
    pace: string;
    /** Mês em que chega no ritmo atual */
    projectedMonth: string | null;
    monthsLeft: number | null;
    /** Quanto guardar por mês para chegar na data */
    monthlyNeeded: string | null;
    onTrack: boolean | null;
    lastContributionAt: string | null;
    /** Quanto do guardado está em investimentos ligados (com rendimento) */
    investedValue?: string;
    investments?: GoalInvestment[];
    createdAt: string;
    /** Só no detalhe */
    contributions?: GoalContribution[];
}

export interface GoalInput {
    name: string;
    targetAmount: number;
    targetDate?: string | null;
    color?: string | null;
    accountId?: string | null;
    notes?: string | null;
    status?: GoalStatus;
}

export interface ContributionInput {
    kind: GoalContributionKind;
    amount: number;
    date?: string;
    accountId?: string;
    note?: string | null;
}

export interface EmergencySuggestion {
    basisMonths: number;
    monthlyAverage: string;
    months: number;
    suggested: string;
}