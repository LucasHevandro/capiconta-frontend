'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useLogin } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import { GoogleButton } from '@/components/auth/google-button';
import {
    errorAlertClass,
    inputClass,
    labelClass,
    linkClass,
    primaryButtonClass,
} from '@/lib/form-styles';

export function LoginForm() {
    const login = useLogin();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        login.mutate({ email, password });
    }

    return (
        <div className="flex flex-col gap-4">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                <h2 className="font-display text-[28px] font-semibold">
                    Bem-vindo de volta
                </h2>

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

                <label className={labelClass}>
                    Senha
                    <input
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Sua senha"
                        className={inputClass}
                    />
                </label>

                <div className="flex justify-end text-sm">
                    <Link href="/esqueci-senha" className={linkClass}>
                        Esqueci minha senha
                    </Link>
                </div>

                {login.isError && (
                    <p role="alert" className={errorAlertClass}>
                        {getErrorMessage(login.error, 'E-mail ou senha incorretos')}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={login.isPending || !email || !password}
                    className={primaryButtonClass}
                >
                    {login.isPending ? 'Entrando…' : 'Entrar'}
                </button>
            </form>

            <GoogleButton />

            <p className="text-center text-sm text-muted">
                Ainda não tem conta?{' '}
                <Link href="/cadastro" className={linkClass}>
                    Criar conta
                </Link>
            </p>
        </div>
    );
}