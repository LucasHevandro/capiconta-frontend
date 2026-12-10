'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useConfirmEmail } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import { errorAlertClass, linkClass, primaryButtonClass, successAlertClass } from '@/lib/form-styles';

/**
 * Link do e-mail de troca de endereço. A confirmação espera um toque: programas de e-mail
 * abrem links sozinhos para checar, e isso não pode trocar o e-mail de ninguém.
 */
export function ConfirmEmailView() {
    const token = useSearchParams().get('token') ?? '';
    const confirm = useConfirmEmail();

    if (!token) {
        return (
            <div className="flex flex-col gap-4">
                <h2 className="font-display text-[28px] font-semibold">Link inválido</h2>
                <p className={errorAlertClass}>Este link de confirmação está incompleto. Peça a troca de novo em Configurações.</p>
                <Link href="/login" className={linkClass}>
                    Ir para o login
                </Link>
            </div>
        );
    }

    if (confirm.isSuccess) {
        return (
            <div className="flex flex-col gap-4">
                <h2 className="font-display text-[28px] font-semibold">E-mail confirmado</h2>
                <p role="status" className={successAlertClass}>
                    {confirm.data.message}
                </p>
                <Link href="/login" className={`${primaryButtonClass} grid place-items-center`}>
                    Entrar com o novo e-mail
                </Link>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <h2 className="font-display text-[28px] font-semibold">Confirmar novo e-mail</h2>
            <p className="text-[15px] text-muted">
                Confirme para passar a entrar na Capiconta com este endereço. Depois disso, é preciso entrar de novo em
                todos os aparelhos.
            </p>
            {confirm.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(confirm.error, 'Não foi possível confirmar o e-mail')}
                </p>
            )}
            <button
                type="button"
                onClick={() => confirm.mutate(token)}
                disabled={confirm.isPending}
                className={primaryButtonClass}
            >
                {confirm.isPending ? 'Confirmando…' : 'Confirmar e-mail'}
            </button>
        </div>
    );
}