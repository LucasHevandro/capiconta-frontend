import { apiClient } from '../http/api-client';
import type { PushSubscriptionInput } from '@/core/domain/push/push.types';

export interface IPushRepository {
    /** Chave pública VAPID; null quando as notificações estão desligadas no servidor */
    publicKey(): Promise<string | null>;
    subscribe(input: PushSubscriptionInput): Promise<void>;
    unsubscribe(endpoint: string): Promise<void>;
    /** Notificação de teste; devolve para quantos aparelhos foi */
    test(): Promise<{ sent: number }>;
}

export class HttpPushRepository implements IPushRepository {
    async publicKey() {
        const { data } = await apiClient.get<{ publicKey: string | null }>('/push/public-key');
        return data.publicKey;
    }

    async subscribe(input: PushSubscriptionInput) {
        await apiClient.post('/push/subscriptions', input);
    }

    async unsubscribe(endpoint: string) {
        await apiClient.delete('/push/subscriptions', { data: { endpoint } });
    }

    async test() {
        const { data } = await apiClient.post<{ sent: number }>('/push/test');
        return data;
    }
}