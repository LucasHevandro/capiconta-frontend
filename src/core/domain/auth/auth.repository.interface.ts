import type {
    AuthResponse,
    AuthUser,
    ChangePasswordInput,
    IdentityConfirmation,
    ProfileInput,
    LoginCredentials,
    RegisterCredentials,
} from './auth.types';
import type { DataExport } from '@/lib/data-export';

export interface IAuthRepository {
    login(credentials: LoginCredentials): Promise<AuthResponse>;
    register(credentials: RegisterCredentials): Promise<AuthResponse>;
    googleLogin(credential: string): Promise<AuthResponse>;
    logout(): Promise<void>;
    me(): Promise<AuthUser>;
    /** Marca o onboarding como concluído (ou pulado) */
    completeOnboarding(): Promise<AuthUser>;
    updateProfile(input: ProfileInput): Promise<AuthUser>;
    /** Troca a senha e guarda os tokens novos: os outros aparelhos saem, este continua */
    changePassword(input: ChangePasswordInput): Promise<void>;
    requestEmailChange(input: IdentityConfirmation & { newEmail: string }): Promise<{ message: string }>;
    /** Link do e-mail novo: troca o e-mail e encerra as sessões (inclusive esta) */
    confirmEmail(token: string): Promise<{ message: string }>;
    revokeOtherSessions(): Promise<{ revoked: number }>;
    deleteAccount(input: IdentityConfirmation): Promise<void>;
    /** Tudo o que a conta registrou (portabilidade), como o backend devolve */
    exportData(): Promise<DataExport>;
    forgotPassword(email: string): Promise<{ message: string }>;
    resetPassword(token: string, password: string): Promise<{ message: string }>;
}