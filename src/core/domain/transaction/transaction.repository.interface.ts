import type {
    MonthSummary,
    Transaction,
    TransactionFilters,
    TransactionInput,
    TransactionPage,
} from './transaction.types';

export interface ITransactionRepository {
    list(filters: TransactionFilters): Promise<TransactionPage>;
    summary(month: string): Promise<MonthSummary>;
    create(input: TransactionInput): Promise<Transaction>;
    update(id: string, input: Partial<TransactionInput>): Promise<Transaction>;
    remove(id: string): Promise<void>;
}