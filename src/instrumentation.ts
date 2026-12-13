import * as Sentry from '@sentry/nextjs';

/** Lado do servidor do Next (renderização). O proxy e o navegador têm a configuração deles. */
export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const { sentryOptions } = await import('@/lib/sentry-options');
        const options = sentryOptions();
        if (options) Sentry.init(options);
    }
}

export const onRequestError = Sentry.captureRequestError;