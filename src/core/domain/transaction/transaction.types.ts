import type { AccountType } from '../account/account.types';
import type { CategoryKind } from '../category/category.types';
import type { Payslip } from '../recurrence/recurrence.types';

export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

/** one = só este lançamento; group = todas as parcelas da compra */
export type TransactionScope = 'one' | 'group';

export interface TransactionInstallment {
    groupId: string;
    number: number;
    total: number;
}

export interface Transaction {
    id: string;
    type: TransactionType;
    amount: string;
    description: string;
    date: string; // AAAA-MM-DD
    paid: boolean;
    notes: string | null;
    account: { id: string; name: string; type: AccountType };
    destinationAccount: { id: string; name: string; type: AccountType } | null;
    category: { id: string; name: string; kind: CategoryKind; color: string | null } | null;
    recurrenceId: string | null;
    referenceMonth: string | null;
    /** Cartão: fatura (mês do vencimento) a que pertence */
    invoiceMonth: string | null;
    installment: TransactionInstallment | null;
    isDebtPayment: boolean;
    /** Aporte ou retirada de meta: só muda pela tela de Metas */
    isGoalContribution?: boolean;
    /** Salário com holerite: as linhas do mês. Só muda pela conta fixa, em Contas fixas */
    payslip?: Payslip | null;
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
    /** Em compra parcelada, o valor TOTAL */
    amount: number;
    description: string;
    date: string;
    paid?: boolean;
    notes?: string | null;
    accountId: string;
    destinationAccountId?: string | null;
    categoryId?: string | null;
    /** Só na criação de compra no cartão */
    installments?: number;
    /** Parcelas que já passaram antes de usar o app */
    paidInstallments?: number;
    /** Força a fatura (AAAA-MM). Padrão: calculada pela data. */
    invoiceMonth?: string | null;
}

/** Lançamento que a pessoa repete (o servidor agrupa os últimos 4 meses) */
export interface TransactionSuggestion {
    type: TransactionType;
    description: string;
    categoryId: string | null;
    accountId: string;
    destinationAccountId: string | null;
    /** O valor que mais se repete */
    amount: string;
    /** O mesmo valor na maioria das vezes */
    sameAmount: boolean;
    count: number;
    lastDate: string;
}

/** Linha de extrato revisada, pronta para importar */
export interface ImportRowInput {
    type: 'INCOME' | 'EXPENSE';
    amount: number;
    description: string;
    date: string;
    categoryId: string;
}

export interface ImportResult {
    created: number;
    /** Já existiam na conta (mesmo dia, tipo, valor e descrição) */
    skipped: number;
    failed: { index: number; message: string }[];
}

export interface TransactionSuggestions {
    /** Atalhos de um toque: repetidos 3 vezes ou mais */
    shortcuts: TransactionSuggestion[];
    /** Para o lançamento rápido achar categoria e conta pela descrição */
    history: TransactionSuggestion[];
}
