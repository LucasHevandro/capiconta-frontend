import { detectPushSupport, type PushSupport } from './push';
import type { IPushRepository } from '@/infrastructure/repositories/push.repository';

/** O que este navegador oferece, lido na hora (só no cliente). */
export function devicePushSupport(): PushSupport {
    const nav = navigator as Navigator & { standalone?: boolean };
    const isIOS = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    return detectPushSupport({
        hasServiceWorker: 'serviceWorker' in nav,
        hasPushManager: 'PushManager' in window,
        hasNotification: 'Notification' in window,
        isIOS,
        isStandalone: window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true,
    });
}

/** Inscrição deste aparelho, se houver (sem registrar o service worker). */
export async function currentPushSubscription() {
    const registration = await navigator.serviceWorker.getRegistration('/');
    return (await registration?.pushManager.getSubscription()) ?? null;
}

/**
 * O service worker já é registrado pelo layout em produção; aqui garante que existe
 * (também no next dev, para dar para testar) e espera ele ficar ativo.
 */
export async function ensureServiceWorker() {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (!existing) await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    return navigator.serviceWorker.ready;
}

/**
 * Desliga os lembretes deste aparelho (no servidor e no navegador). Usado também no
 * logout: o aparelho não pode continuar recebendo as contas de quem saiu.
 */
export async function turnOffPushOnThisDevice(push: IPushRepository) {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const subscription = await currentPushSubscription();
    if (!subscription) return;
    await push.unsubscribe(subscription.endpoint).catch(() => undefined);
    await subscription.unsubscribe();
}