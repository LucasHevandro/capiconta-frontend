export type PayoffStrategy = 'AVALANCHE' | 'SNOWBALL';
export type VariableBasis = 'LAST_MONTHS' | 'CURRENT_MONTH_PACE' | 'MANUAL' | 'NONE';

export interface ForecastParams {
    months: number;
    variableMonthly?: number;
    debtExtra?: number;
    strategy?: PayoffStrategy;
}

export interface ForecastMonth {
    month: string;
    income: string;
    fixedIncome: string;
    plannedIncome: string;
    expense: string;
    fixedExpense: string;
    plannedExpense: string;
    debtPayments: string;
    variableExpense: string;
    net: string;
    endBalance: string;
    planned: { description: string; type: 'INCOME' | 'EXPENSE'; amount: string; date: string }[];
}

export interface Forecast {
    startMonth: string;
    months: number;
    startingBalance: string;
    endBalance: string;
    lowest: { month: string; balance: string };
    firstNegativeMonth: string | null;
    assumptions: {
        variableMonthly: string;
        variableBasis: VariableBasis;
        variableBasisMonths: number;
        variableSpentThisMonth: string;
        debtExtra: string;
        strategy: PayoffStrategy | null;
        debtsFreeMonth: string | null;
    };
    warnings: string[];
    items: ForecastMonth[];
}