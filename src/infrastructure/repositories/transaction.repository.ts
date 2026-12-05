import { apiClient } from '../http/api-client';
import type { ITransactionRepository } from '@/core/domain/transaction/transaction.repository.interface';
import type {
    MonthSummary,
    Transaction,
    TransactionFilters,
    TransactionInput,
    TransactionPage,
} from '@/core/domain/transaction/transaction.types';

export class HttpTransactionRepository implements ITransactionRepository {
    async list(filters: TransactionFilters) {
        const { data } = await apiClient.get<TransactionPage>('/transactions', {
            params: filters,
        });
        return data;
    }

    async summary(month: string) {
        const { data } = await apiClient.get<MonthSummary>('/transactions/summary', {
            params: { month },
        });
        return data;
    }

    async create(input: TransactionInput) {
        const { data } = await apiClient.post<Transaction>('/transactions', input);
        return data;
    }

    async update(id: string, input: Partial<TransactionInput>) {
        const { data } = await apiClient.patch<Transaction>(`/transactions/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/transactions/${id}`);
    }
}