'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { SetBudgetInput } from '@/core/domain/budget/budget.types';

/**
 * Prefixo 'transactions' de propósito: qualquer lançamento novo, conta fixa paga
 * ou parcela no cartão já atualiza o orçamento.
 */
export const budgetKeys = {
    all: ['transactions', 'budgets'] as const,
    summary: (month: string) => ['transactions', 'budgets', 'summary', month] as const,
    suggestions: (month: string) => ['transactions', 'budgets', 'suggestions', month] as const,
};

export function useBudget(month: string) {
    const { budget } = useRepositories();
    return useQuery({
        queryKey: budgetKeys.summary(month),
        queryFn: () => budget.summary(month),
        placeholderData: keepPreviousData,
    });
}

export function useBudgetSuggestions(month: string) {
    const { budget } = useRepositories();
    return useQuery({
        queryKey: budgetKeys.suggestions(month),
        queryFn: () => budget.suggestions(month),
    });
}

function useInvalidateBudgets() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey: budgetKeys.all });
}

export function useSetBudget() {
    const { budget } = useRepositories();
    const invalidate = useInvalidateBudgets();
    return useMutation({
        mutationFn: ({ categoryId, input }: { categoryId: string; input: SetBudgetInput }) =>
            budget.set(categoryId, input),
        onSuccess: invalidate,
    });
}

export function useRemoveBudgetOverride() {
    const { budget } = useRepositories();
    const invalidate = useInvalidateBudgets();
    return useMutation({
        mutationFn: ({ categoryId, month }: { categoryId: string; month: string }) =>
            budget.removeOverride(categoryId, month),
        onSuccess: invalidate,
    });
}