import { apiClient } from '../http/api-client';
import type { ITransactionRepository } from '@/core/domain/transaction/transaction.repository.interface';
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
} from '@/core/domain/transaction/transaction.types';

export class HttpTransactionRepository implements ITransactionRepository {
    async list(filters: TransactionFilters) {
        const { data } = await apiClient.get<TransactionPage>('/transactions', {
            params: filters,
        });
        return data;
    }

    async get(id: string) {
        const { data } = await apiClient.get<Transaction>(`/transactions/${id}`);
        return data;
    }

    async summary(month: string) {
        const { data } = await apiClient.get<MonthSummary>('/transactions/summary', {
            params: { month },
        });
        return data;
    }

    async suggestions() {
        const { data } = await apiClient.get<TransactionSuggestions>('/transactions/suggestions');
        return data;
    }

    async create(input: TransactionInput) {
        const { data } = await apiClient.post<Transaction>('/transactions', input);
        return data;
    }

    async importStatement(accountId: string, rows: ImportRowInput[]) {
        const { data } = await apiClient.post<ImportResult>('/transactions/import', { accountId, rows });
        return data;
    }

    async update(id: string, input: Partial<TransactionInput>, scope: TransactionScope = 'one') {
        const { data } = await apiClient.patch<Transaction>(`/transactions/${id}`, input, {
            params: scope === 'group' ? { scope } : undefined,
        });
        return data;
    }

    async remove(id: string, scope: TransactionScope = 'one') {
        await apiClient.delete(`/transactions/${id}`, {
            params: scope === 'group' ? { scope } : undefined,
        });
    }
}