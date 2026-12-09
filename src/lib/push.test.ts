import { describe, expect, it } from 'vitest';
import { detectPushSupport, toSubscriptionBody, urlBase64ToUint8Array, type PushEnvironment } from './push';

const desktop: PushEnvironment = {
    hasServiceWorker: true,
    hasPushManager: true,
    hasNotification: true,
    isIOS: false,
    isStandalone: false,
};

describe('notificações push', () => {
    it('converte a chave base64url (sem padding, com - e _)', () => {
        expect(Array.from(urlBase64ToUint8Array('-_8'))).toEqual([0xfb, 0xff]);
        expect(urlBase64ToUint8Array('BNbxGYNMhEIi9zrneh7mqV4oUanjLUK3m-mYZBc62frMKrEoMk88r3Lk596T0ck9xlT-ePlGdhJDuF2v0kZ6ED4')).toHaveLength(65);
    });

    it('navegador comum com tudo: suporta', () => {
        expect(detectPushSupport(desktop)).toBe('supported');
    });

    it('iPhone no Safari: precisa adicionar à tela de início', () => {
        expect(detectPushSupport({ ...desktop, isIOS: true, hasPushManager: false })).toBe('ios-needs-install');
    });

    it('iPhone com o app instalado: suporta', () => {
        expect(detectPushSupport({ ...desktop, isIOS: true, isStandalone: true })).toBe('supported');
    });

    it('sem PushManager (navegador antigo): não suporta', () => {
        expect(detectPushSupport({ ...desktop, hasPushManager: false })).toBe('unsupported');
    });

    it('manda para a API só endpoint e chaves', () => {
        const json = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', expirationTime: null, keys: { p256dh: 'p', auth: 'a' } };
        expect(toSubscriptionBody(json)).toEqual({ endpoint: json.endpoint, keys: { p256dh: 'p', auth: 'a' } });
        expect(() => toSubscriptionBody({ endpoint: json.endpoint })).toThrow('incompleta');
    });
});