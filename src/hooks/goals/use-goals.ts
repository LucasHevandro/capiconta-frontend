'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import { useInvalidateFinance } from '@/hooks/transactions/use-transactions';
import type { ContributionInput, GoalInput } from '@/core/domain/goal/goal.types';

/**
 * Prefixo 'transactions' de propósito: editar ou excluir em Lançamentos a
 * transferência de um aporte já atualiza as metas.
 */
export const goalKeys = {
    all: ['transactions', 'goals'] as const,
    list: (includeArchived: boolean) => ['transactions', 'goals', 'list', { includeArchived }] as const,
    detail: (id: string) => ['transactions', 'goals', 'detail', id] as const,
    emergency: ['transactions', 'goals', 'emergency'] as const,
};

export function useGoals(includeArchived = false) {
    const { goal } = useRepositories();
    return useQuery({
        queryKey: goalKeys.list(includeArchived),
        queryFn: () => goal.list(includeArchived),
    });
}

export function useGoal(id: string | null) {
    const { goal } = useRepositories();
    return useQuery({
        queryKey: goalKeys.detail(id ?? ''),
        queryFn: () => goal.get(id!),
        enabled: Boolean(id),
    });
}

export function useEmergencySuggestion(enabled = true) {
    const { goal } = useRepositories();
    return useQuery({
        queryKey: goalKeys.emergency,
        queryFn: () => goal.emergencySuggestion(),
        enabled,
    });
}

// Aporte vira transferência: saldos, lançamentos e metas mudam juntos
export function useCreateGoal() {
    const { goal } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (input: GoalInput) => goal.create(input),
        onSuccess: invalidate,
    });
}

export function useUpdateGoal() {
    const { goal } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: Partial<GoalInput> }) => goal.update(id, input),
        onSuccess: invalidate,
    });
}

export function useDeleteGoal() {
    const { goal } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (id: string) => goal.remove(id),
        onSuccess: invalidate,
    });
}

export function useContribute() {
    const { goal } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: ContributionInput }) => goal.contribute(id, input),
        onSuccess: invalidate,
    });
}

export function useRemoveContribution() {
    const { goal } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, contributionId }: { id: string; contributionId: string }) =>
            goal.removeContribution(id, contributionId),
        onSuccess: invalidate,
    });
}