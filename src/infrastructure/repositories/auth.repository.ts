import { apiClient, tokenStorage } from '../http/api-client';
import type { IAuthRepository } from '@/core/domain/auth/auth.repository.interface';
import type {
    AuthResponse,
    AuthTokens,
    AuthUser,
    ChangePasswordInput,
    IdentityConfirmation,
    ProfileInput,
    LoginCredentials,
    RegisterCredentials,
} from '@/core/domain/auth/auth.types';
import type { DataExport } from '@/lib/data-export';

export class HttpAuthRepository implements IAuthRepository {
    async login(credentials: LoginCredentials) {
        const { data } = await apiClient.post<AuthResponse>('/auth/login', credentials);
        tokenStorage.setTokens(data.accessToken, data.refreshToken);
        return data;
    }

    async register(credentials: RegisterCredentials) {
        const { data } = await apiClient.post<AuthResponse>('/auth/register', credentials);
        tokenStorage.setTokens(data.accessToken, data.refreshToken);
        return data;
    }

    async googleLogin(credential: string) {
        const { data } = await apiClient.post<AuthResponse>('/auth/google', { credential });
        tokenStorage.setTokens(data.accessToken, data.refreshToken);
        return data;
    }

    async logout() {
        try {
            await apiClient.post('/auth/logout');
        } finally {
            tokenStorage.clearTokens();
        }
    }

    async me() {
        const { data } = await apiClient.get<AuthUser>('/auth/me');
        return data;
    }

    async completeOnboarding() {
        const { data } = await apiClient.post<AuthUser>('/auth/me/onboarding');
        return data;
    }

    async updateProfile(input: ProfileInput) {
        const { data } = await apiClient.patch<AuthUser>('/auth/me', input);
        return data;
    }

    async changePassword(input: ChangePasswordInput) {
        const { data } = await apiClient.post<AuthTokens>('/auth/me/password', input);
        tokenStorage.setTokens(data.accessToken, data.refreshToken);
    }

    async requestEmailChange(input: IdentityConfirmation & { newEmail: string }) {
        const { data } = await apiClient.post<{ message: string }>('/auth/me/email', input);
        return data;
    }

    async confirmEmail(token: string) {
        const { data } = await apiClient.post<{ message: string }>('/auth/confirm-email', { token });
        // As sessões foram encerradas no servidor: esta também precisa entrar de novo
        tokenStorage.clearTokens();
        return data;
    }

    async revokeOtherSessions() {
        const refreshToken = tokenStorage.getRefreshToken();
        if (!refreshToken) throw new Error('Sessão não encontrada neste aparelho. Entre de novo.');
        const { data } = await apiClient.post<{ revoked: number }>('/auth/me/sessions/revoke-others', { refreshToken });
        return data;
    }

    async deleteAccount(input: IdentityConfirmation) {
        await apiClient.delete('/auth/me', { data: input });
        tokenStorage.clearTokens();
    }

    async exportData() {
        const { data } = await apiClient.get<DataExport>('/auth/me/export');
        return data;
    }

    async forgotPassword(email: string) {
        const { data } = await apiClient.post<{ message: string }>(
            '/auth/forgot-password',
            { email },
        );
        return data;
    }

    async resetPassword(token: string, password: string) {
        const { data } = await apiClient.post<{ message: string }>(
            '/auth/reset-password',
            { token, password },
        );
        return data;
    }
}