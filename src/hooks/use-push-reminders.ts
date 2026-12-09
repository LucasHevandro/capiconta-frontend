'use client';

import { useEffect, useState } from 'react';
import { useRepositories } from '@/providers/repositories.provider';
import { toSubscriptionBody, urlBase64ToUint8Array } from '@/lib/push';
import { currentPushSubscription, devicePushSupport, ensureServiceWorker, turnOffPushOnThisDevice } from '@/lib/push-device';
import { getErrorMessage } from '@/lib/utils';

/**
 * checking: lendo o estado do aparelho. unsupported: navegador sem push. ios-install: iPhone fora
 * do app instalado. denied: a pessoa bloqueou as notificações. off/on: lembretes neste aparelho.
 */
export type PushReminderStatus = 'checking' | 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on';

export function usePushReminders() {
    const { push } = useRepositories();
    const [status, setStatus] = useState<PushReminderStatus>('checking');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        async function check(): Promise<PushReminderStatus> {
            const support = devicePushSupport();
            if (support === 'ios-needs-install') return 'ios-install';
            if (support === 'unsupported') return 'unsupported';
            if (Notification.permission === 'denied') return 'denied';
            const subscription = await currentPushSubscription();
            if (!subscription) return 'off';
            // Reenvia: se outra conta usou este aparelho antes, a inscrição passa para quem está logado
            push.subscribe(toSubscriptionBody(subscription.toJSON())).catch(() => undefined);
            return 'on';
        }
        check()
            .catch((): PushReminderStatus => 'unsupported')
            .then((next) => {
                if (!cancelled) setStatus(next);
            });
        return () => {
            cancelled = true;
        };
    }, [push]);

    async function run(action: () => Promise<void>, fallback: string) {
        setBusy(true);
        setError(null);
        setNotice(null);
        try {
            await action();
        } catch (e) {
            setError(getErrorMessage(e, fallback));
        } finally {
            setBusy(false);
        }
    }

    const enable = () =>
        run(async () => {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                setStatus(permission === 'denied' ? 'denied' : 'off');
                return;
            }
            const key = await push.publicKey();
            if (!key) throw new Error('As notificações ainda não estão disponíveis no servidor.');

            const registration = await ensureServiceWorker();
            const subscription =
                (await registration.pushManager.getSubscription()) ??
                (await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(key),
                }));
            try {
                await push.subscribe(toSubscriptionBody(subscription.toJSON()));
            } catch (e) {
                // Sem o servidor saber, a inscrição não serve: desfaz para não ficar pela metade
                await subscription.unsubscribe().catch(() => undefined);
                throw e;
            }
            setStatus('on');
        }, 'Não foi possível ativar os lembretes neste aparelho.');

    const disable = () =>
        run(async () => {
            await turnOffPushOnThisDevice(push);
            setStatus('off');
        }, 'Não foi possível desativar os lembretes.');

    const sendTest = () =>
        run(async () => {
            const { sent } = await push.test();
            setNotice(
                sent > 0
                    ? 'Teste enviado. A notificação deve aparecer em alguns segundos.'
                    : 'Nenhum aparelho recebeu o teste. Desative e ative de novo.',
            );
        }, 'Não foi possível enviar o teste.');

    return { status, busy, error, notice, enable, disable, sendTest };
}