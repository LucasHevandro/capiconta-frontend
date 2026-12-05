import type {
    MonthSummary,
    Transaction,
    TransactionFilters,
    TransactionInput,
    TransactionPage,
    TransactionScope,
} from './transaction.types';

export interface ITransactionRepository {
    list(filters: TransactionFilters): Promise<TransactionPage>;
    get(id: string): Promise<Transaction>;
    summary(month: string): Promise<MonthSummary>;
    create(input: TransactionInput): Promise<Transaction>;
    update(id: string, input: Partial<TransactionInput>, scope?: TransactionScope): Promise<Transaction>;
    remove(id: string, scope?: TransactionScope): Promise<void>;
}