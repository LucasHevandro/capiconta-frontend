// Conta 2 (frontend): repositório e hooks da conta, link do nome no menu e rota /confirmar-email.
// Uso, na raiz do frontend:  node scripts/conta-2-frontend.mjs
import { readFileSync, writeFileSync } from 'node:fs';

function patch(file, edits) {
    const original = readFileSync(file, 'utf8');
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    let text = original.replace(/\r\n/g, '\n');
    for (const [from, to] of edits) {
        const count = text.split(from).length - 1;
        if (count !== 1) throw new Error(`${file}: trecho encontrado ${count} vezes (esperado 1):\n${from}`);
        text = text.replace(from, to);
    }
    writeFileSync(file, eol === '\n' ? text : text.replace(/\n/g, eol));
    console.log('ok', file);
}

patch("src/components/layout/mobile-nav.tsx", [
    [
        "\n                <div className=\"mt-5 flex items-center gap-3 border-t border-line pt-4\">\n                    <span className=\"grid size-10 shrink-0 place-items-center rounded-full bg-forest-2 text-sm font-semibold text-white\">\n                        {initials(user?.name)}\n                    </span>\n                    <span className=\"flex min-w-0 flex-1 flex-col leading-tight\">\n                        <span className=\"truncate font-medium\">{user?.name}</span>\n                        <span className=\"truncate text-[13px] text-muted\">{user?.email}</span>\n                    </span>\n                    <button\n                        type=\"button\"",
        "\n                <div className=\"mt-5 flex items-center gap-3 border-t border-line pt-4\">\n                    {/* O nome abre Configurações › Minha conta */}\n                    <Link\n                        href=\"/configuracoes?aba=conta\"\n                        onClick={() => setMoreOpen(false)}\n                        className=\"flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl hover:bg-hover\"\n                    >\n                        <span className=\"grid size-10 shrink-0 place-items-center rounded-full bg-forest-2 text-sm font-semibold text-white\">\n                            {initials(user?.name)}\n                        </span>\n                        <span className=\"flex min-w-0 flex-1 flex-col leading-tight\">\n                            <span className=\"truncate font-medium\">{user?.name}</span>\n                            <span className=\"truncate text-[13px] text-muted\">Minha conta</span>\n                        </span>\n                    </Link>\n                    <button\n                        type=\"button\""
    ]
]);

patch("src/components/layout/sidebar.tsx", [
    [
        "\n            <div className=\"flex items-center gap-2.5 border-t border-white/15 px-2 pt-4 collapsed:flex-col collapsed:px-0\">\n                <span\n                    title={user ? `${user.name} · ${user.email}` : undefined}\n                    className=\"grid size-9 shrink-0 place-items-center rounded-full bg-forest-3 text-sm font-semibold\"\n                >\n                    {initials(user?.name)}\n                </span>\n                <span className=\"flex min-w-0 flex-1 flex-col text-sm leading-tight collapsed:hidden\">\n                    <span className=\"truncate font-medium text-white\">{user?.name}</span>\n                    <span className=\"truncate text-[13px] text-forest-muted\">{user?.email}</span>\n                </span>\n                <button\n                    type=\"button\"\n                    onClick={() => logout.mutate()}",
        "\n            <div className=\"flex items-center gap-2.5 border-t border-white/15 px-2 pt-4 collapsed:flex-col collapsed:px-0\">\n                {/* O nome abre Configurações › Minha conta */}\n                <Link\n                    href=\"/configuracoes?aba=conta\"\n                    title={user ? `${user.name} · ${user.email} · Minha conta` : 'Minha conta'}\n                    className=\"flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] p-1 hover:bg-forest-2 collapsed:flex-none collapsed:p-0\"\n                >\n                    <span className=\"grid size-9 shrink-0 place-items-center rounded-full bg-forest-3 text-sm font-semibold\">\n                        {initials(user?.name)}\n                    </span>\n                    <span className=\"flex min-w-0 flex-1 flex-col text-sm leading-tight collapsed:hidden\">\n                        <span className=\"truncate font-medium text-white\">{user?.name}</span>\n                        <span className=\"truncate text-[13px] text-forest-muted\">{user?.email}</span>\n                    </span>\n                </Link>\n                <button\n                    type=\"button\"\n                    onClick={() => logout.mutate()}"
    ]
]);

patch("src/core/domain/auth/auth.repository.interface.ts", [
    [
        "import type {\n    AuthResponse,\n    AuthUser,\n    LoginCredentials,\n    RegisterCredentials,\n} from './auth.types';",
        "import type {\n    AuthResponse,\n    AuthUser,\n    ChangePasswordInput,\n    IdentityConfirmation,\n    ProfileInput,\n    LoginCredentials,\n    RegisterCredentials,\n} from './auth.types';"
    ],
    [
        "\n    /** Marca o onboarding como concluído (ou pulado) */\n    completeOnboarding(): Promise<AuthUser>;\n    forgotPassword(email: string): Promise<{ message: string }>;",
        "\n    /** Marca o onboarding como concluído (ou pulado) */\n    completeOnboarding(): Promise<AuthUser>;\n    updateProfile(input: ProfileInput): Promise<AuthUser>;\n    /** Troca a senha e guarda os tokens novos: os outros aparelhos saem, este continua */\n    changePassword(input: ChangePasswordInput): Promise<void>;\n    requestEmailChange(input: IdentityConfirmation & { newEmail: string }): Promise<{ message: string }>;\n    /** Link do e-mail novo: troca o e-mail e encerra as sessões (inclusive esta) */\n    confirmEmail(token: string): Promise<{ message: string }>;\n    revokeOtherSessions(): Promise<{ revoked: number }>;\n    deleteAccount(input: IdentityConfirmation): Promise<void>;\n    forgotPassword(email: string): Promise<{ message: string }>;"
    ]
]);

patch("src/core/domain/auth/auth.types.ts", [
    [
        "\n    /** Quando concluiu ou pulou o onboarding; null = conta nova, ainda não passou por ele */\n    onboardedAt: string | null;\n}\n\nexport interface LoginCredentials {\n    email: string;\n    password: string;",
        "\n    /** Quando concluiu ou pulou o onboarding; null = conta nova, ainda não passou por ele */\n    onboardedAt: string | null;\n    /** false = conta só do Google: não tem senha (a tela mostra \"Criar senha\") */\n    hasPassword: boolean;\n}\n\nexport interface ProfileInput {\n    name?: string;\n    /** 1 a 28; null apaga */\n    salaryDay?: number | null;\n}\n\nexport interface ChangePasswordInput {\n    /** Obrigatória quando a conta já tem senha */\n    currentPassword?: string;\n    newPassword: string;\n}\n\n/** Confirmação de operação sensível: a senha, ou o e-mail digitado em conta só do Google */\nexport interface IdentityConfirmation {\n    password?: string;\n    confirmEmail?: string;\n}\n\nexport interface LoginCredentials {\n    email: string;\n    password: string;"
    ]
]);

patch("src/hooks/auth/use-auth.ts", [
    [
        "\nimport { turnOffPushOnThisDevice } from '@/lib/push-device';\nimport type {\n    AuthResponse,\n    LoginCredentials,\n    RegisterCredentials,",
        "\nimport { turnOffPushOnThisDevice } from '@/lib/push-device';\nimport type {\n    AuthUser,\n    ChangePasswordInput,\n    IdentityConfirmation,\n    ProfileInput,\n    AuthResponse,\n    LoginCredentials,\n    RegisterCredentials,"
    ],
    [
        "\n            router.replace('/login');\n        },\n    });\n}\n\nexport function useForgotPassword() {\n    const { auth } = useRepositories();",
        "\n            router.replace('/login');\n        },\n    });\n}\n\n// ─── Minha conta ────────────────────────────────────────────────────────────\n\nexport function useUpdateProfile() {\n    const { auth } = useRepositories();\n    const queryClient = useQueryClient();\n    return useMutation({\n        mutationFn: (input: ProfileInput) => auth.updateProfile(input),\n        onSuccess: (user: AuthUser) => queryClient.setQueryData(ME_KEY, user),\n    });\n}\n\nexport function useChangePassword() {\n    const { auth } = useRepositories();\n    const queryClient = useQueryClient();\n    return useMutation({\n        mutationFn: (input: ChangePasswordInput) => auth.changePassword(input),\n        // Conta só do Google acabou de criar uma senha\n        onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),\n    });\n}\n\nexport function useRequestEmailChange() {\n    const { auth } = useRepositories();\n    return useMutation({\n        mutationFn: (input: IdentityConfirmation & { newEmail: string }) => auth.requestEmailChange(input),\n    });\n}\n\nexport function useConfirmEmail() {\n    const { auth } = useRepositories();\n    const queryClient = useQueryClient();\n    return useMutation({\n        mutationFn: (token: string) => auth.confirmEmail(token),\n        onSuccess: () => queryClient.clear(),\n    });\n}\n\nexport function useRevokeOtherSessions() {\n    const { auth } = useRepositories();\n    return useMutation({ mutationFn: () => auth.revokeOtherSessions() });\n}\n\n/** Exclui a conta: some com os lembretes deste aparelho e volta para o login. */\nexport function useDeleteAccount() {\n    const { auth, push } = useRepositories();\n    const router = useRouter();\n    const queryClient = useQueryClient();\n    return useMutation({\n        mutationFn: async (input: IdentityConfirmation) => {\n            await auth.deleteAccount(input);\n            // No servidor os aparelhos já foram apagados com a conta; aqui só desliga a inscrição local\n            await turnOffPushOnThisDevice(push).catch(() => undefined);\n        },\n        onSuccess: () => {\n            queryClient.clear();\n            router.replace('/login');\n        },\n    });\n}\n\nexport function useForgotPassword() {\n    const { auth } = useRepositories();"
    ]
]);

patch("src/infrastructure/repositories/auth.repository.ts", [
    [
        "\nimport type { IAuthRepository } from '@/core/domain/auth/auth.repository.interface';\nimport type {\n    AuthResponse,\n    AuthUser,\n    LoginCredentials,\n    RegisterCredentials,\n} from '@/core/domain/auth/auth.types';",
        "\nimport type { IAuthRepository } from '@/core/domain/auth/auth.repository.interface';\nimport type {\n    AuthResponse,\n    AuthTokens,\n    AuthUser,\n    ChangePasswordInput,\n    IdentityConfirmation,\n    ProfileInput,\n    LoginCredentials,\n    RegisterCredentials,\n} from '@/core/domain/auth/auth.types';"
    ],
    [
        "\n        const { data } = await apiClient.post<AuthUser>('/auth/me/onboarding');\n        return data;\n    }\n\n    async forgotPassword(email: string) {\n        const { data } = await apiClient.post<{ message: string }>(",
        "\n        const { data } = await apiClient.post<AuthUser>('/auth/me/onboarding');\n        return data;\n    }\n\n    async updateProfile(input: ProfileInput) {\n        const { data } = await apiClient.patch<AuthUser>('/auth/me', input);\n        return data;\n    }\n\n    async changePassword(input: ChangePasswordInput) {\n        const { data } = await apiClient.post<AuthTokens>('/auth/me/password', input);\n        tokenStorage.setTokens(data.accessToken, data.refreshToken);\n    }\n\n    async requestEmailChange(input: IdentityConfirmation & { newEmail: string }) {\n        const { data } = await apiClient.post<{ message: string }>('/auth/me/email', input);\n        return data;\n    }\n\n    async confirmEmail(token: string) {\n        const { data } = await apiClient.post<{ message: string }>('/auth/confirm-email', { token });\n        // As sessões foram encerradas no servidor: esta também precisa entrar de novo\n        tokenStorage.clearTokens();\n        return data;\n    }\n\n    async revokeOtherSessions() {\n        const refreshToken = tokenStorage.getRefreshToken();\n        if (!refreshToken) throw new Error('Sessão não encontrada neste aparelho. Entre de novo.');\n        const { data } = await apiClient.post<{ revoked: number }>('/auth/me/sessions/revoke-others', { refreshToken });\n        return data;\n    }\n\n    async deleteAccount(input: IdentityConfirmation) {\n        await apiClient.delete('/auth/me', { data: input });\n        tokenStorage.clearTokens();\n    }\n\n    async forgotPassword(email: string) {\n        const { data } = await apiClient.post<{ message: string }>("
    ]
]);

patch("src/proxy.ts", [
    [
        "\nconst AUTH_ROUTES = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha'];\n/** Quem já está logado não precisa ver estas. */\nconst GUEST_ONLY = ['/login', '/cadastro'];",
        "\nconst AUTH_ROUTES = ['/login', '/cadastro', '/esqueci-senha', '/redefinir-senha', '/confirmar-email'];\n/** Quem já está logado não precisa ver estas. */\nconst GUEST_ONLY = ['/login', '/cadastro'];"
    ]
]);