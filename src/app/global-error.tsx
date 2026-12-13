'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

/**
 * Último recurso: erro no próprio layout raiz, quando nem a tela de erro do app consegue
 * aparecer. Substitui o <html> inteiro, por isso os estilos são simples e diretos.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        Sentry.captureException(error);
    }, [error]);

    return (
        <html lang="pt-BR">
            <body
                style={{
                    margin: 0,
                    minHeight: '100vh',
                    display: 'grid',
                    placeItems: 'center',
                    background: '#f4f3ee',
                    color: '#15201c',
                    fontFamily: 'system-ui, sans-serif',
                }}
            >
                <main style={{ maxWidth: 420, padding: 24, textAlign: 'center' }}>
                    <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>O Capiconta não abriu</h1>
                    <p style={{ margin: '0 0 20px', color: '#5b6762' }}>
                        Algo deu errado do nosso lado. Tente de novo em instantes.
                    </p>
                    <button
                        type="button"
                        onClick={reset}
                        style={{
                            height: 48,
                            padding: '0 24px',
                            border: 0,
                            borderRadius: 12,
                            background: '#12221d',
                            color: '#c7f36b',
                            fontSize: 16,
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        Tentar de novo
                    </button>
                </main>
            </body>
        </html>
    );
}