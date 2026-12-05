import type { CategoryKind } from '../category/category.types';

export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

export interface Transaction {
    id: string;
    type: TransactionType;
    amount: string;
    description: string;
    date: string; // AAAA-MM-DD
    paid: boolean;
    notes: string | null;
    account: { id: string; name: string };
    destinationAccount: { id: string; name: string } | null;
    category: { id: string; name: string; kind: CategoryKind; color: string | null } | null;
    recurrenceId: string | null;
    referenceMonth: string | null;
    isDebtPayment: boolean;
    createdAt: string;
}

export interface TransactionFilters {
    month: string;
    type?: TransactionType;
    categoryId?: string;
    accountId?: string;
    search?: string;
    paid?: boolean;
    page?: number;
    limit?: number;
}

export interface TransactionPage {
    month: string;
    page: number;
    limit: number;
    total: number;
    items: Transaction[];
}

interface Totals {
    paid: string;
    pending: string;
    total: string;
}

export interface MonthSummary {
    month: string;
    count: number;
    income: Totals;
    expense: Totals;
    result: string;
}

export interface TransactionInput {
    type: TransactionType;
    amount: number;
    description: string;
    date: string;
    paid?: boolean;
    notes?: string | null;
    accountId: string;
    destinationAccountId?: string | null;
    categoryId?: string | null;
}