import type { PayoffStrategy } from '@/core/domain/forecast/forecast.types';

export type { PayoffStrategy };
export type PayoffMode = PayoffStrategy | 'MINIMUM';

export interface LumpSum {
    month: string; // AAAA-MM
    amount: number;
}

export interface PayoffPlanParams {
    strategy: PayoffStrategy;
    extraMonthly: number;
    lumpSums: LumpSum[];
}

export interface PayoffScenario {
    mode: PayoffMode;
    /** null = não quita em 50 anos */
    payoffMonth: string | null;
    monthsToPayoff: number | null;
    totalInterest: string;
    totalPaid: string;
}

export interface PayoffPlanDebt {
    id: string;
    name: string;
    payoffMonth: string | null;
    interestPaid: string;
    totalPaid: string;
}

export interface PayoffPlan {
    startMonth: string;
    strategy: PayoffStrategy;
    extraMonthly: string;
    totalBalance: string;
    plan: PayoffScenario & {
        timeline: { month: string; balance: string }[];
        /** Já vem na ordem em que as dívidas terminam */
        debts: PayoffPlanDebt[];
    };
    alternative: PayoffScenario;
    minimumOnly: PayoffScenario & { balanceWhenPlanEnds: string | null };
    interestSavedVsMinimum: string | null;
}