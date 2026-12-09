/**
 * Peças puras das notificações push: convertem a chave do servidor e decidem se este
 * navegador consegue receber lembretes. O que mexe no navegador fica em lib/push-device.ts.
 */

/** Chave pública VAPID (base64url) → bytes, como o pushManager.subscribe() pede. */
export function urlBase64ToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
    const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const bytes = new Uint8Array(new ArrayBuffer(raw.length));
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
}

export interface PushEnvironment {
    hasServiceWorker: boolean;
    hasPushManager: boolean;
    hasNotification: boolean;
    isIOS: boolean;
    /** Aberto pelo ícone da tela de início (PWA instalado) */
    isStandalone: boolean;
}

export type PushSupport = 'supported' | 'ios-needs-install' | 'unsupported';

/** No iPhone, o push só existe com o app adicionado à tela de início (iOS 16.4+). */
export function detectPushSupport(env: PushEnvironment): PushSupport {
    if (env.isIOS && !env.isStandalone) return 'ios-needs-install';
    return env.hasServiceWorker && env.hasPushManager && env.hasNotification ? 'supported' : 'unsupported';
}

/** Só o que a API aceita do PushSubscription.toJSON() do navegador. */
export function toSubscriptionBody(json: PushSubscriptionJSON) {
    if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
        throw new Error('O navegador devolveu uma inscrição incompleta.');
    }
    return { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } };
}