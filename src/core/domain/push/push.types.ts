/** Inscrição de um aparelho nas notificações, como a API espera */
export interface PushSubscriptionInput {
    endpoint: string;
    keys: { p256dh: string; auth: string };
}