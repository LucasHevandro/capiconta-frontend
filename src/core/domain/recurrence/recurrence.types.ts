export type RecurrenceType = 'INCOME' | 'EXPENSE';
export type OccurrenceStatus = 'PAID' | 'PENDING' | 'OVERDUE';

export interface Recurrence {
    id: string;
    type: RecurrenceType;
    description: string;
    amount: string;
    variable: boolean;
    /** Valor previsto: o cadastrado, ou a média dos últimos 3 pagamentos se variável */
    expectedAmount: string;
    dayOfMonth: number;
    startDate: string;
    endDate: string | null;
    active: boolean;
    account: { id: string; name: string };
    category: { id: string; name: string; color: string | null } | null;
    occurrence: {
        month: string;
        dueDate: string;
        applies: boolean;
        status: OccurrenceStatus | null;
        transaction: { id: string; amount: string; date: string; paid: boolean } | null;
    };
}

export interface RecurrenceMonth {
    month: string;
    summary: {
        income: { total: string; received: string; pending: string };
        expense: { total: string; paid: string; pending: string };
        pendingCount: number;
        overdueCount: number;
    };
    items: Recurrence[];
}

export interface RecurrenceInput {
    type: RecurrenceType;
    description: string;
    amount: number;
    variable?: boolean;
    dayOfMonth: number;
    startDate?: string;
    endDate?: string | null;
    accountId: string;
    categoryId: string;
    active?: boolean;
}

export interface PayRecurrenceInput {
    month: string;
    amount?: number;
    date?: string;
    accountId?: string;
}