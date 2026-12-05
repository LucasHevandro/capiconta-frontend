'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useLogin } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';

const inputClass =
    'h-12 w-full rounded-[10px] border border-field bg-surface px-3.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-brand';

export function LoginForm() {
    const login = useLogin();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        login.mutate({ email, password });
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <h2 className="font-display text-[28px] font-semibold">
                Bem-vindo de volta
            </h2>

            <label className="flex flex-col gap-1.5 text-sm font-medium">
                E-mail
                <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className={inputClass}
                />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium">
                Senha
                <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Sua senha"
                    className={inputClass}
                />
            </label>

            <div className="flex justify-end text-sm">
                <Link href="/esqueci-senha" className="text-brand hover:text-forest">
                    Esqueci minha senha
                </Link>
            </div>

            {login.isError && (
                <p
                    role="alert"
                    className="rounded-xl bg-danger-bg px-3.5 py-3 text-sm text-danger-ink"
                >
                    {getErrorMessage(login.error, 'E-mail ou senha incorretos')}
                </p>
            )}

            <button
                type="submit"
                disabled={login.isPending || !email || !password}
                className="h-[50px] rounded-xl bg-forest font-semibold text-white transition hover:bg-forest-2 disabled:opacity-50"
            >
                {login.isPending ? 'Entrando…' : 'Entrar'}
            </button>

            <p className="text-center text-sm text-muted">
                Ainda não tem conta?{' '}
                <Link href="/cadastro" className="font-medium text-brand hover:text-forest">
                    Criar conta
                </Link>
            </p>
        </form>
    );
}