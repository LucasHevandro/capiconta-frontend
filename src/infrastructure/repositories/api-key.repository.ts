import { apiClient } from '../http/api-client';
import type { ApiKey, ApiKeyInput, CreatedApiKey } from '@/core/domain/api-key/api-key.types';

export interface IApiKeyRepository {
    list(): Promise<ApiKey[]>;
    create(input: ApiKeyInput): Promise<CreatedApiKey>;
    revoke(id: string): Promise<void>;
}

export class HttpApiKeyRepository implements IApiKeyRepository {
    async list() {
        const { data } = await apiClient.get<ApiKey[]>('/api-keys');
        return data;
    }

    async create(input: ApiKeyInput) {
        const { data } = await apiClient.post<CreatedApiKey>('/api-keys', input);
        return data;
    }

    async revoke(id: string) {
        await apiClient.delete(`/api-keys/${id}`);
    }
}