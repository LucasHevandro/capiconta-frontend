'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

/**
 * Contagem de visitas da Vercel (sem cookies). Tira a query string antes de enviar:
 * links de e-mail como /redefinir-senha?token=… e /confirmar-email?token=… levam códigos
 * de uso único que não podem ir para as estatísticas.
 */
function withoutQuery(event: BeforeSendEvent): BeforeSendEvent {
    const url = new URL(event.url);
    url.search = '';
    url.hash = '';
    return { ...event, url: url.toString() };
}

export function VercelAnalytics() {
    return <Analytics beforeSend={withoutQuery} />;
}