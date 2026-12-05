import { apiClient } from '../http/api-client';
import type { IGoalRepository } from '@/core/domain/goal/goal.repository.interface';
import type {
    ContributionInput,
    EmergencySuggestion,
    Goal,
    GoalInput,
} from '@/core/domain/goal/goal.types';

export class HttpGoalRepository implements IGoalRepository {
    async list(includeArchived = false) {
        const { data } = await apiClient.get<Goal[]>('/goals', {
            params: includeArchived ? { includeArchived: true } : undefined,
        });
        return data;
    }

    async get(id: string) {
        const { data } = await apiClient.get<Goal>(`/goals/${id}`);
        return data;
    }

    async emergencySuggestion() {
        const { data } = await apiClient.get<EmergencySuggestion>('/goals/suggestions/emergency');
        return data;
    }

    async create(input: GoalInput) {
        const { data } = await apiClient.post<Goal>('/goals', input);
        return data;
    }

    async update(id: string, input: Partial<GoalInput>) {
        const { data } = await apiClient.patch<Goal>(`/goals/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/goals/${id}`);
    }

    async contribute(id: string, input: ContributionInput) {
        const { data } = await apiClient.post<Goal>(`/goals/${id}/contributions`, input);
        return data;
    }

    async removeContribution(id: string, contributionId: string) {
        const { data } = await apiClient.delete<Goal>(`/goals/${id}/contributions/${contributionId}`);
        return data;
    }
}