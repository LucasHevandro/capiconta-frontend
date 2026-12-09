'use client';

import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { GOOGLE_CLIENT_ID } from '@/providers/google-oauth.provider';
import { useGoogleLogin } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';

/** Limites do botão do Google (em px): ele não encolhe sozinho, a largura vai fixa no iframe. */
const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

/**
 * Largura do contêiner, para o botão caber em telas estreitas (com 400px fixos,
 * ele passava da borda do cartão num celular de 360px). Só atualiza quando muda
 * de verdade, porque cada largura nova redesenha o botão.
 */
function useContainerWidth() {
    const ref = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState<number | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => {
            const next = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.floor(el.clientWidth)));
            setWidth((prev) => (prev === next ? prev : next));
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return [ref, width] as const;
}

export function GoogleButton() {
    const google = useGoogleLogin();
    const [containerRef, width] = useContainerWidth();

    if (!GOOGLE_CLIENT_ID) return null;

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 text-[13px] text-muted">
                <span className="h-px flex-1 bg-line" />
                ou
                <span className="h-px flex-1 bg-line" />
            </div>

            {/* Altura fixa: o espaço do botão não pula enquanto a largura é medida */}
            <div ref={containerRef} className="flex h-10 justify-center">
                {width !== null && (
                    <GoogleLogin
                        onSuccess={({ credential }) => {
                            if (credential) google.mutate(credential);
                        }}
                        onError={() => google.reset()}
                        text="continue_with"
                        shape="rectangular"
                        size="large"
                        width={width}
                    />
                )}
            </div>

            {google.isPending && (
                <p className="text-center text-sm text-muted">Entrando com Google…</p>
            )}
            {google.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(google.error, 'Não foi possível entrar com o Google')}
                </p>
            )}
        </div>
    );
}