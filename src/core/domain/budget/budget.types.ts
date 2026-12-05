export type BudgetStatus = 'OK' | 'WARNING' | 'OVER';
export type BudgetScope = 'default' | 'month';

export interface BudgetCategory {
    id: string;
    name: string;
    color: string | null;
    archived: boolean;
}

export interface BudgetItem {
    category: BudgetCategory;
    /** Limite que vale neste mês */
    amount: string;
    /** DEFAULT = valor padrão; MONTH = ajustado só neste mês */
    source: 'DEFAULT' | 'MONTH';
    defaultAmount: string | null;
    defaultSince: string | null;
    spent: string;
    /** Previstos + contas fixas pendentes no mês */
    committed: string;
    remaining: string;
    percent: number;
    status: BudgetStatus;
    /** Só no mês atual: como o mês deve fechar no ritmo de hoje */
    projected: string | null;
}

export interface BudgetSummary {
    month: string;
    isCurrent: boolean;
    daysInMonth: number;
    daysLeft: number;
    totals: {
        budgeted: string;
        spent: string;
        committed: string;
        remaining: string;
        dailyAllowance: string | null;
        spentOutsideBudget: string;
    };
    items: BudgetItem[];
    unbudgeted: { category: BudgetCategory; spent: string; committed: string }[];
}

export interface BudgetSuggestions {
    month: string;
    basisMonths: number;
    items: { categoryId: string; average: string; lastMonth: string }[];
}

export interface SetBudgetInput {
    /** null = sem limite */
    amount: number | null;
    month: string;
    scope: BudgetScope;
}