import type {
    AuthResponse,
    AuthUser,
    LoginCredentials,
    RegisterCredentials,
} from './auth.types';

export interface IAuthRepository {
    login(credentials: LoginCredentials): Promise<AuthResponse>;
    register(credentials: RegisterCredentials): Promise<AuthResponse>;
    googleLogin(credential: string): Promise<AuthResponse>;
    logout(): Promise<void>;
    me(): Promise<AuthUser>;
    /** Marca o onboarding como concluído (ou pulado) */
    completeOnboarding(): Promise<AuthUser>;
    forgotPassword(email: string): Promise<{ message: string }>;
    resetPassword(token: string, password: string): Promise<{ message: string }>;
}