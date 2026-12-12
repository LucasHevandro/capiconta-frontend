'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import { useInvalidateFinance } from '@/hooks/transactions/use-transactions';
import type {
    CreateInvestmentInput,
    IncomeInput,
    InvestmentKind,
    OperationInput,
    PerformancePeriod,
    PortfolioTargetsInput,
    UpdateInvestmentInput,
} from '@/core/domain/investment/investment.types';

/**
 * Prefixo 'transactions' de propósito (como nas metas): toda operação mexe em contas,
 * lançamentos e metas, e o useInvalidateFinance já atualiza tudo junto.
 */
export const investmentKeys = {
    all: ['transactions', 'investments'] as const,
    list: (includeArchived: boolean) => ['transactions', 'investments', 'list', { includeArchived }] as const,
    detail: (id: string) => ['transactions', 'investments', 'detail', id] as const,
    summary: ['transactions', 'investments', 'summary'] as const,
    performance: (period: PerformancePeriod) => ['transactions', 'investments', 'performance', period] as const,
    lookup: (kind: string, code: string) => ['investment-lookup', kind, code] as const,
    coins: ['investment-coins'] as const,
    rates: ['investment-rates'] as const,
};

export function useInvestments(includeArchived = false) {
    const { investment } = useRepositories();
    return useQuery({
        queryKey: investmentKeys.list(includeArchived),
        queryFn: () => investment.list(includeArchived),
    });
}

export function useInvestment(id: string | null) {
    const { investment } = useRepositories();
    return useQuery({
        queryKey: investmentKeys.detail(id ?? ''),
        queryFn: () => investment.get(id!),
        enabled: Boolean(id),
    });
}

export function usePortfolioSummary() {
    const { investment } = useRepositories();
    return useQuery({ queryKey: investmentKeys.summary, queryFn: () => investment.summary() });
}

export function usePortfolioPerformance(period: PerformancePeriod) {
    const { investment } = useRepositories();
    return useQuery({
        queryKey: investmentKeys.performance(period),
        queryFn: () => investment.performance(period),
        placeholderData: (previous) => previous, // troca de período sem piscar
    });
}

/** Busca um código (B3 ou CoinGecko); só roda com código preenchido. */
export function useInvestmentLookup(kind: Exclude<InvestmentKind, 'FIXED_INCOME'>, code: string) {
    const { investment } = useRepositories();
    return useQuery({
        queryKey: investmentKeys.lookup(kind, code),
        queryFn: () => investment.lookup(kind, code),
        enabled: code.trim().length >= 2,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
}

export function useCoins() {
    const { investment } = useRepositories();
    return useQuery({ queryKey: investmentKeys.coins, queryFn: () => investment.coins(), staleTime: Infinity });
}

export function useCreateInvestment() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (input: CreateInvestmentInput) => investment.create(input),
        onSuccess: invalidate,
    });
}

export function useUpdateInvestment() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: UpdateInvestmentInput }) => investment.update(id, input),
        onSuccess: invalidate,
    });
}

/** Salva a carteira ideal; o resumo traz as metas de volta. */
export function useUpdatePortfolioTargets() {
    const { investment } = useRepositories();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: PortfolioTargetsInput) => investment.updateTargets(input),
        // Só as metas mudam: contas e lançamentos ficam como estão
        onSuccess: () => queryClient.invalidateQueries({ queryKey: investmentKeys.summary }),
    });
}

export function useDeleteInvestment() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (id: string) => investment.remove(id),
        onSuccess: invalidate,
    });
}

export function useAddOperation() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: OperationInput }) => investment.addOperation(id, input),
        onSuccess: invalidate,
    });
}

export function useRemoveOperation() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, operationId }: { id: string; operationId: string }) =>
            investment.removeOperation(id, operationId),
        onSuccess: invalidate,
    });
}

export function useAddIncome() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: IncomeInput }) => investment.addIncome(id, input),
        onSuccess: invalidate,
    });
}

export function useRemoveIncome() {
    const { investment } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, incomeId }: { id: string; incomeId: string }) => investment.removeIncome(id, incomeId),
        onSuccess: invalidate,
    });
}

/** CDI de hoje e poupança, para os simuladores. Muda uma vez por dia. */
export function useInvestmentRates() {
    const { investment } = useRepositories();
    return useQuery({
        queryKey: investmentKeys.rates,
        queryFn: () => investment.rates(),
        staleTime: 60 * 60 * 1000,
    });
}
