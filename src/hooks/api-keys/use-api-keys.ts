'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { ApiKeyInput } from '@/core/domain/api-key/api-key.types';

const apiKeyKeys = { all: ['api-keys'] as const };

export function useApiKeys() {
    const { apiKey } = useRepositories();
    return useQuery({ queryKey: apiKeyKeys.all, queryFn: () => apiKey.list() });
}

export function useCreateApiKey() {
    const { apiKey } = useRepositories();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: ApiKeyInput) => apiKey.create(input),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: apiKeyKeys.all }),
    });
}

export function useRevokeApiKey() {
    const { apiKey } = useRepositories();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => apiKey.revoke(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: apiKeyKeys.all }),
    });
}