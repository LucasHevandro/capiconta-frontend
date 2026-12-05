export type UpcomingKind = 'RECURRENCE' | 'INVOICE' | 'DEBT' | 'PLANNED';

export interface UpcomingItem {
    kind: UpcomingKind;
    /** id da conta fixa, cartão, dívida ou lançamento */
    refId: string;
    /** Mês de referência (conta fixa / fatura) */
    month: string | null;
    description: string;
    type: 'INCOME' | 'EXPENSE';
    amount: string;
    date: string;
    overdue: boolean;
}

export interface Overview {
    today: string;
    horizonDays: number;
    upcoming: {
        totalExpense: string;
        totalIncome: string;
        overdueCount: number;
        items: UpcomingItem[];
    };
    spending: {
        month: string;
        total: string;
        items: {
            category: { id: string; name: string; color: string | null } | null;
            /** true = soma das categorias menores ("Outras") */
            others: boolean;
            amount: string;
            percent: number;
        }[];
    };
}