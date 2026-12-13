import type { BrowserOptions } from '@sentry/nextjs';

/**
 * Configuração do Sentry, igual no navegador e no servidor. Sem NEXT_PUBLIC_SENTRY_DSN
 * devolve null e nada é ligado (desenvolvimento, testes, prévias).
 *
 * Só erros, sem desempenho nem gravação de tela. E nada de dado pessoal ou financeiro: sem
 * usuário e IP, cookies, cabeçalhos, corpos de requisição, query string (os links de e-mail
 * levam tokens) e variáveis locais.
 */
export function sentryOptions(): BrowserOptions | null {
    const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
    if (!dsn) return null;
    return {
        dsn,
        environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
        release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
        tracesSampleRate: 0,
        dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: false,
            httpBodies: [],
            urlQueryParams: false,
            stackFrameVariables: false,
        },
        // Ruído de navegador que não é erro do app
        ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications'],
    };
}

/** https://chave@o123.ingest.us.sentry.io/456 → https://o123.ingest.us.sentry.io, para a CSP. */
export function sentryOrigin(dsn: string | undefined): string | null {
    if (!dsn) return null;
    try {
        return new URL(dsn).origin;
    } catch {
        return null;
    }
}