'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { primaryButtonClass } from '@/lib/form-styles';

/**
 * Erro ao montar uma tela do app. Fica dentro do layout (sidebar e menu continuam), com
 * caminho de volta, em vez da tela padrão do Next.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
        // A tela de erro segura o erro: sem isto, o Sentry não ficaria sabendo
        Sentry.captureException(error);
    }, [error]);

    return (
        <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-20 text-center">
            <AlertTriangle className="size-10 text-expense" aria-hidden />
            <h1 className="font-display text-2xl font-semibold">Esta tela não abriu</h1>
            <p className="text-muted">
                Algo deu errado ao mostrar estes dados. Tente de novo; se continuar, volte ao início.
            </p>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <button type="button" onClick={reset} className={`${primaryButtonClass} px-6`}>
                    Tentar de novo
                </button>
                <Link
                    href="/inicio"
                    className="grid h-[50px] place-items-center rounded-xl border border-field px-6 font-medium hover:border-brand-strong"
                >
                    Voltar ao início
                </Link>
            </div>
        </main>
    );
}