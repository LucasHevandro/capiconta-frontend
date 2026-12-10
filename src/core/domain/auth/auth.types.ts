export interface AuthUser {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    salaryDay: number | null;
    /** Quando concluiu ou pulou o onboarding; null = conta nova, ainda não passou por ele */
    onboardedAt: string | null;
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