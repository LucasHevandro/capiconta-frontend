'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRepositories } from '@/providers/repositories.provider';
import { getRedirectTarget } from '@/lib/auth-routing';
import { turnOffPushOnThisDevice } from '@/lib/push-device';
import type {
    AuthResponse,
    LoginCredentials,
    RegisterCredentials,
} from '@/core/domain/auth/auth.types';

export const ME_KEY = ['auth', 'me'] as const;

export function useMe() {
    const { auth } = useRepositories();
    return useQuery({ queryKey: ME_KEY, queryFn: () => auth.me() });
}

/**
 * Depois de qualquer login bem-sucedido: guarda o usuário e segue para o destino.
 * Conta nova (onboardedAt null) vai antes para o onboarding, em /comecar.
 */
function useAfterLogin() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();

    return (data: AuthResponse) => {
        queryClient.setQueryData(ME_KEY, data.user);
        router.replace(data.user.onboardedAt === null ? '/comecar' : getRedirectTarget(searchParams));
    };
}

/** Concluir ou pular o onboarding: não volta a aparecer, em nenhum aparelho. */
export function useCompleteOnboarding() {
    const { auth } = useRepositories();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => auth.completeOnboarding(),
        onSuccess: (user) => queryClient.setQueryData(ME_KEY, user),
    });
}

export function useLogin() {
    const { auth } = useRepositories();
    const afterLogin = useAfterLogin();

    return useMutation({
        mutationFn: (credentials: LoginCredentials) => auth.login(credentials),
        onSuccess: afterLogin,
    });
}

export function useRegister() {
    const { auth } = useRepositories();
    const afterLogin = useAfterLogin();

    return useMutation({
        mutationFn: (credentials: RegisterCredentials) => auth.register(credentials),
        onSuccess: afterLogin,
    });
}

export function useGoogleLogin() {
    const { auth } = useRepositories();
    const afterLogin = useAfterLogin();

    return useMutation({
        mutationFn: (credential: string) => auth.googleLogin(credential),
        onSuccess: afterLogin,
    });
}

export function useLogout() {
    const { auth, push } = useRepositories();
    const router = useRouter();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            // Antes do logout (ainda com o token): o aparelho para de receber os lembretes desta conta
            await turnOffPushOnThisDevice(push).catch(() => undefined);
            await auth.logout();
        },
        onSettled: () => {
            queryClient.clear();
            router.replace('/login');
        },
    });
}

export function useForgotPassword() {
    const { auth } = useRepositories();
    return useMutation({
        mutationFn: (email: string) => auth.forgotPassword(email),
    });
}

export function useResetPassword() {
    const { auth } = useRepositories();
    return useMutation({
        mutationFn: ({ token, password }: { token: string; password: string }) =>
            auth.resetPassword(token, password),
    });
}