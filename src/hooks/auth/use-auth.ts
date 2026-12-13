'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRepositories } from '@/providers/repositories.provider';
import { getRedirectTarget } from '@/lib/auth-routing';
import { turnOffPushOnThisDevice } from '@/lib/push-device';
import { downloadFile, transactionsCsv } from '@/lib/data-export';
import type {
    AuthUser,
    ChangePasswordInput,
    IdentityConfirmation,
    ProfileInput,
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

// ─── Minha conta ────────────────────────────────────────────────────────────

export function useUpdateProfile() {
    const { auth } = useRepositories();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: ProfileInput) => auth.updateProfile(input),
        onSuccess: (user: AuthUser) => queryClient.setQueryData(ME_KEY, user),
    });
}

export function useChangePassword() {
    const { auth } = useRepositories();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: ChangePasswordInput) => auth.changePassword(input),
        // Conta só do Google acabou de criar uma senha
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
    });
}

export function useRequestEmailChange() {
    const { auth } = useRepositories();
    return useMutation({
        mutationFn: (input: IdentityConfirmation & { newEmail: string }) => auth.requestEmailChange(input),
    });
}

export function useConfirmEmail() {
    const { auth } = useRepositories();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (token: string) => auth.confirmEmail(token),
        onSuccess: () => queryClient.clear(),
    });
}

export function useRevokeOtherSessions() {
    const { auth } = useRepositories();
    return useMutation({ mutationFn: () => auth.revokeOtherSessions() });
}

/** Baixa os dados da conta: tudo em JSON, ou só os lançamentos em planilha (CSV). */
export function useExportData() {
    const { auth } = useRepositories();
    return useMutation({
        mutationFn: async (format: 'json' | 'csv') => {
            const data = await auth.exportData();
            const day = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso do aparelho
            if (format === 'json') {
                downloadFile(JSON.stringify(data, null, 2), `capiconta-dados-${day}.json`, 'application/json');
            } else {
                downloadFile(transactionsCsv(data), `capiconta-lancamentos-${day}.csv`, 'text/csv;charset=utf-8');
            }
        },
    });
}

/** Exclui a conta: some com os lembretes deste aparelho e volta para o login. */
export function useDeleteAccount() {
    const { auth, push } = useRepositories();
    const router = useRouter();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: IdentityConfirmation) => {
            await auth.deleteAccount(input);
            // No servidor os aparelhos já foram apagados com a conta; aqui só desliga a inscrição local
            await turnOffPushOnThisDevice(push).catch(() => undefined);
        },
        onSuccess: () => {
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