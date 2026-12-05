import { apiClient } from '../http/api-client';
import type { IAccountRepository } from '@/core/domain/account/account.repository.interface';
import type { Account, AccountInput } from '@/core/domain/account/account.types';

export class HttpAccountRepository implements IAccountRepository {
    async list(includeArchived = false) {
        const { data } = await apiClient.get<Account[]>('/accounts', {
            params: includeArchived ? { includeArchived: true } : undefined,
        });
        return data;
    }

    async create(input: AccountInput) {
        const { data } = await apiClient.post<Account>('/accounts', input);
        return data;
    }

    async update(id: string, input: Partial<AccountInput>) {
        const { data } = await apiClient.patch<Account>(`/accounts/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/accounts/${id}`);
    }
}