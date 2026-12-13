export interface AuthUser {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    salaryDay: number | null;
    /** Quando concluiu ou pulou o onboarding; null = conta nova, ainda não passou por ele */
    onboardedAt: string | null;
    /** false = conta só do Google: não tem senha (a tela mostra "Criar senha") */
    hasPassword: boolean;
    /** Recebe o resumo do mês por e-mail e notificação */
    monthlySummary: boolean;
}

export interface ProfileInput {
    name?: string;
    /** 1 a 28; null apaga */
    salaryDay?: number | null;
    monthlySummary?: boolean;
}

export interface ChangePasswordInput {
    /** Obrigatória quando a conta já tem senha */
    currentPassword?: string;
    newPassword: string;
}

/** Confirmação de operação sensível: a senha, ou o e-mail digitado em conta só do Google */
export interface IdentityConfirmation {
    password?: string;
    confirmEmail?: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials {
    name: string;
    email: string;
    password: string;
    salaryDay?: number;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
    user: AuthUser;
}