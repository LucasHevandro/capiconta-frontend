'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useResetPassword } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import {
    errorAlertClass,
    inputClass,
    labelClass,
    linkClass,
    primaryButtonClass,
    successAlertClass,
} from '@/lib/form-styles';

export function ResetPasswordForm() {
    const token = useSearchParams().get('token') ?? '';
    const reset = useResetPassword();
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');

    const mismatch = confirm.length > 0 && confirm !== password;
    const canSubmit = password.length >= 8 && confirm === password;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (canSubmit) reset.mutate({ token, password });
    }

    if (!token) {
        return (
            <div className="flex flex-col gap-4">
                <h2 className="font-display text-[28px] font-semibold">Link inválido</h2>
                <p className={errorAlertClass}>
                    Este link de redefinição está incompleto. Peça um novo e-mail.
                </p>
                <Link href="/esqueci-senha" className={linkClass}>
                    Pedir novo link
                </Link>
            </div>
        );
    }

    if (reset.isSuccess) {
        return (
            <div className="flex flex-col gap-4">
                <h2 className="font-display text-[28px] font-semibold">Senha alterada</h2>
                <p role="status" className={successAlertClass}>
                    {reset.data.message}
                </p>
                <Link
                    href="/login"
                    className={`${primaryButtonClass} grid place-items-center`}
                >
                    Ir para o login
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <h2 className="font-display text-[28px] font-semibold">Crie uma nova senha</h2>

            <label className={labelClass}>
                Nova senha
                <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo de 8 caracteres"
                    className={inputClass}
                />
            </label>

            <label className={labelClass}>
                Confirme a nova senha
                <input
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={inputClass}
                    aria-invalid={mismatch}
                />
                {mismatch && (
                    <span className="text-[13px] font-normal text-expense">
                        As senhas não são iguais
                    </span>
                )}
            </label>

            {reset.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(reset.error, 'Não foi possível redefinir a senha')}
                </p>
            )}

            <button
                type="submit"
                disabled={reset.isPending || !canSubmit}
                className={primaryButtonClass}
            >
                {reset.isPending ? 'Salvando…' : 'Salvar nova senha'}
            </button>

            {reset.isError && (
                <Link href="/esqueci-senha" className={`${linkClass} text-center text-sm`}>
                    Pedir novo link
                </Link>
            )}
        </form>
    );
}