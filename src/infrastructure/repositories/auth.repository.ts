import { apiClient, tokenStorage } from '../http/api-client';
import type { IAuthRepository } from '@/core/domain/auth/auth.repository.interface';
import type {
    AuthResponse,
    AuthUser,
    LoginCredentials,
    RegisterCredentials,
} from '@/core/domain/auth/auth.types';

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