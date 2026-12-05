'use client';

import { useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';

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