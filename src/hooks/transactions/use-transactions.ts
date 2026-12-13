'use client';

import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import { accountKeys } from '@/hooks/accounts/use-accounts';
import { categoryKeys } from '@/hooks/categories/use-categories';
import type {
    ImportRowInput,
    TransactionFilters,
    TransactionInput,
    TransactionScope,
} from '@/core/domain/transaction/transaction.types';
import { recurrenceKeys } from '@/hooks/recurrences/use-recurrences';
import { debtKeys } from '@/hooks/debts/use-debts';

export const transactionKeys = {
    all: ['transactions'] as const,
    list: (filters: TransactionFilters) => ['transactions', 'list', filters] as const,
    summary: (month: string) => ['transactions', 'summary', month] as const,
    suggestions: ['transactions', 'suggestions'] as const,
};

export function useTransactions(filters: TransactionFilters) {
    const { transaction } = useRepositories();
    return useQuery({
        queryKey: transactionKeys.list(filters),
        queryFn: () => transaction.list(filters),
        placeholderData: keepPreviousData, // mantém a lista anterior enquanto troca filtro/mês
    });
}

export function useMonthSummary(month: string) {
    const { transaction } = useRepositories();
    return useQuery({
        queryKey: transactionKeys.summary(month),
        queryFn: () => transaction.summary(month),
        placeholderData: keepPreviousData,
    });
}

/** Atalhos e histórico do lançamento rápido; atualiza junto com os lançamentos. */
export function useTransactionSuggestions(enabled = true) {
    const { transaction } = useRepositories();
    return useQuery({
        queryKey: transactionKeys.suggestions,
        queryFn: () => transaction.suggestions(),
        enabled,
        staleTime: 5 * 60 * 1000,
    });
}

/** Lançamento mexe em saldos e contagens: atualiza tudo que depende dele. */
export function useInvalidateFinance() {
    const queryClient = useQueryClient();
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
            queryClient.invalidateQueries({ queryKey: accountKeys.all }),
            queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
            queryClient.invalidateQueries({ queryKey: recurrenceKeys.all }),
            queryClient.invalidateQueries({ queryKey: debtKeys.all }),
        ]);
}

export function useCreateTransaction() {
    const { transaction } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (input: TransactionInput) => transaction.create(input),
        onSuccess: invalidate,
    });
}

/** Importa um extrato revisado; atualiza saldos, listas e relatórios. */
export function useImportStatement() {
    const { transaction } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ accountId, rows }: { accountId: string; rows: ImportRowInput[] }) =>
            transaction.importStatement(accountId, rows),
        onSuccess: invalidate,
    });
}

export function useUpdateTransaction() {
    const { transaction } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({
            id,
            input,
            scope,
        }: {
            id: string;
            input: Partial<TransactionInput>;
            scope?: TransactionScope;
        }) => transaction.update(id, input, scope),
        onSuccess: invalidate,
    });
}

export function useDeleteTransaction() {
    const { transaction } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, scope }: { id: string; scope?: TransactionScope }) =>
            transaction.remove(id, scope),
        onSuccess: invalidate,
    });
}