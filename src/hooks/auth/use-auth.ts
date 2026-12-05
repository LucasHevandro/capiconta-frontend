'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRepositories } from '@/providers/repositories.provider';
import { getRedirectTarget } from '@/lib/auth-routing';
import type { LoginCredentials } from '@/core/domain/auth/auth.types';

export const ME_KEY = ['auth', 'me'] as const;

export function useMe() {
    const { auth } = useRepositories();
    return useQuery({ queryKey: ME_KEY, queryFn: () => auth.me() });
}

export function useLogin() {
    const { auth } = useRepositories();
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: LoginCredentials) => auth.login(credentials),
        onSuccess: (data) => {
            queryClient.setQueryData(ME_KEY, data.user);
            router.replace(getRedirectTarget(searchParams));
        },
    });
}

export function useLogout() {
    const { auth } = useRepositories();
    const router = useRouter();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => auth.logout(),
        onSettled: () => {
            queryClient.clear();
            router.replace('/login');
        },
    });
}