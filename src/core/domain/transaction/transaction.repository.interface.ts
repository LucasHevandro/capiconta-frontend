import type {
    ImportResult,
    ImportRowInput,
    MonthSummary,
    Transaction,
    TransactionFilters,
    TransactionInput,
    TransactionPage,
    TransactionScope,
    TransactionSuggestions,
} from './transaction.types';

export interface ITransactionRepository {
    list(filters: TransactionFilters): Promise<TransactionPage>;
    get(id: string): Promise<Transaction>;
    summary(month: string): Promise<MonthSummary>;
    suggestions(): Promise<TransactionSuggestions>;
    create(input: TransactionInput): Promise<Transaction>;
    importStatement(accountId: string, rows: ImportRowInput[]): Promise<ImportResult>;
    update(id: string, input: Partial<TransactionInput>, scope?: TransactionScope): Promise<Transaction>;
    remove(id: string, scope?: TransactionScope): Promise<void>;
}