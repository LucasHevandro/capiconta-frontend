import { apiClient } from '../http/api-client';
import type { IBudgetRepository } from '@/core/domain/budget/budget.repository.interface';
import type {
    BudgetSuggestions,
    BudgetSummary,
    SetBudgetInput,
} from '@/core/domain/budget/budget.types';

export class HttpBudgetRepository implements IBudgetRepository {
    async summary(month: string) {
        const { data } = await apiClient.get<BudgetSummary>('/budgets', { params: { month } });
        return data;
    }

    async suggestions(month: string) {
        const { data } = await apiClient.get<BudgetSuggestions>('/budgets/suggestions', {
            params: { month },
        });
        return data;
    }

    async set(categoryId: string, input: SetBudgetInput) {
        const { data } = await apiClient.put<BudgetSummary>(`/budgets/${categoryId}`, input);
        return data;
    }

    async removeOverride(categoryId: string, month: string) {
        const { data } = await apiClient.delete<BudgetSummary>(
            `/budgets/${categoryId}/months/${month}`,
        );
        return data;
    }
}