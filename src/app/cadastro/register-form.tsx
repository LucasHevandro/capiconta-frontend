'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRegister } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import { GoogleButton } from '@/components/auth/google-button';
import {
    errorAlertClass,
    inputClass,
    labelClass,
    linkClass,
    primaryButtonClass,
} from '@/lib/form-styles';

export function RegisterForm() {
    const register = useRegister();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [salaryDay, setSalaryDay] = useState('');

    const day = salaryDay ? Number(salaryDay) : undefined;
    const dayInvalid = day !== undefined && (!Number.isInteger(day) || day < 1 || day > 28);
    const passwordShort = password.length > 0 && password.length < 8;
    const canSubmit =
        name.trim().length >= 2 && email && password.length >= 8 && !dayInvalid;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!canSubmit) return;
        register.mutate({ name: name.trim(), email, password, salaryDay: day });
    }

    return (
        <div className="flex flex-col gap-4">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                <h2 className="font-display text-[28px] font-semibold">Crie sua conta</h2>

                <label className={labelClass}>
                    Nome
                    <input
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Como quer ser chamado"
                        className={inputClass}
                    />
                </label>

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
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo de 8 caracteres"
                        className={inputClass}
                        aria-invalid={passwordShort}
                    />
                    {passwordShort && (
                        <span className="text-[13px] font-normal text-expense">
                            Faltam {8 - password.length} caracteres
                        </span>
                    )}
                </label>

                <label className={labelClass}>
                    Dia em que recebe o salário
                    <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={28}
                        value={salaryDay}
                        onChange={(e) => setSalaryDay(e.target.value)}
                        placeholder="Ex.: 5 (opcional)"
                        className={inputClass}
                        aria-invalid={dayInvalid}
                    />
                    <span className="text-[13px] font-normal text-muted">
                        {dayInvalid
                            ? 'Use um dia entre 1 e 28.'
                            : 'Usado para começar o mês financeiro e montar a previsão. Dá para mudar depois.'}
                    </span>
                </label>

                {register.isError && (
                    <p role="alert" className={errorAlertClass}>
                        {getErrorMessage(register.error, 'Não foi possível criar a conta')}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={register.isPending || !canSubmit}
                    className={primaryButtonClass}
                >
                    {register.isPending ? 'Criando conta…' : 'Criar conta'}
                </button>
                <p className="text-center text-[13px] text-muted">
                    Ao criar a conta, você concorda com os{' '}
                    <Link href="/termos" className={linkClass}>
                        termos de uso
                    </Link>{' '}
                    e a{' '}
                    <Link href="/privacidade" className={linkClass}>
                        política de privacidade
                    </Link>
                    .
                </p>
            </form>

            <GoogleButton />

            <p className="text-center text-sm text-muted">
                Já tem conta?{' '}
                <Link href="/login" className={linkClass}>
                    Entrar
                </Link>
            </p>
        </div>
    );
}