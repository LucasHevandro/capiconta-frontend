'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useForgotPassword } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import {
    errorAlertClass,
    inputClass,
    labelClass,
    linkClass,
    primaryButtonClass,
    successAlertClass,
} from '@/lib/form-styles';

export function ForgotPasswordForm() {
    const forgot = useForgotPassword();
    const [email, setEmail] = useState('');

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        forgot.mutate(email);
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <h2 className="font-display text-[28px] font-semibold">
                Esqueceu a senha?
            </h2>
            <p className="text-[15px] text-muted">
                Informe o e-mail da sua conta e enviamos um link para criar uma nova senha.
            </p>

            {forgot.isSuccess ? (
                <p role="status" className={successAlertClass}>
                    {forgot.data.message} Confira também a caixa de spam.
                </p>
            ) : (
                <>
                    <label className={labelClass}>
                        E-mail
                        <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="voce@email.com"
                            className={inputClass}
                        />
                    </label>

                    {forgot.isError && (
                        <p role="alert" className={errorAlertClass}>
                            {getErrorMessage(forgot.error, 'Não foi possível enviar o e-mail')}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={forgot.isPending || !email}
                        className={primaryButtonClass}
                    >
                        {forgot.isPending ? 'Enviando…' : 'Enviar link'}
                    </button>
                </>
            )}

            <p className="text-center text-sm">
                <Link href="/login" className={linkClass}>
                    Voltar para o login
                </Link>
            </p>
        </form>
    );
}