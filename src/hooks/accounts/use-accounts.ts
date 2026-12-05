'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { AccountInput } from '@/core/domain/account/account.types';

export const accountKeys = {
    all: ['accounts'] as const,
    list: (includeArchived: boolean) => ['accounts', { includeArchived }] as const,
};

export function useAccounts(includeArchived = false) {
    const { account } = useRepositories();
    return useQuery({
        queryKey: accountKeys.list(includeArchived),
        queryFn: () => account.list(includeArchived),
    });
}

/** Conta muda saldos e nomes exibidos nos lançamentos. */
function useInvalidateAccounts() {
    const queryClient = useQueryClient();
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: accountKeys.all }),
            queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        ]);
}

export function useCreateAccount() {
    const { account } = useRepositories();
    const invalidate = useInvalidateAccounts();
    return useMutation({
        mutationFn: (input: AccountInput) => account.create(input),
        onSuccess: invalidate,
    });
}

export function useUpdateAccount() {
    const { account } = useRepositories();
    const invalidate = useInvalidateAccounts();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: Partial<AccountInput> }) =>
            account.update(id, input),
        onSuccess: invalidate,
    });
}

export function useDeleteAccount() {
    const { account } = useRepositories();
    const invalidate = useInvalidateAccounts();
    return useMutation({
        mutationFn: (id: string) => account.remove(id),
        onSuccess: invalidate,
    });
}