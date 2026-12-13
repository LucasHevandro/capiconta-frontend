'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import {
    useChangePassword,
    useDeleteAccount,
    useExportData,
    useMe,
    useRequestEmailChange,
    useRevokeOtherSessions,
    useUpdateProfile,
} from '@/hooks/auth/use-auth';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass, successAlertClass } from '@/lib/form-styles';
import type { AuthUser } from '@/core/domain/auth/auth.types';

const secondaryButtonClass =
    'h-11 self-start rounded-xl border border-field px-4 font-medium hover:border-brand-strong disabled:opacity-50';

/** Configurações › Minha conta: dados, senha, e-mail, aparelhos conectados e exclusão. */
export function AccountSection() {
    const me = useMe();

    if (me.isLoading) return <p className="text-muted">Carregando…</p>;
    if (!me.data) {
        return (
            <p role="alert" className={errorAlertClass}>
                {getErrorMessage(me.error, 'Não foi possível carregar seus dados')}
            </p>
        );
    }

    const user = me.data;
    return (
        <div className="flex flex-col gap-4">
            {/* key: depois de salvar, o formulário recomeça com os valores novos */}
            <ProfileCard key={`${user.name}|${user.salaryDay}`} user={user} />
            <PasswordCard hasPassword={user.hasPassword} />
            <EmailCard user={user} />
            <SessionsCard />
            <ExportCard />
            <DeleteCard user={user} />
        </div>
    );
}

function Card({ title, lead, children, danger }: { title: string; lead?: ReactNode; children: ReactNode; danger?: boolean }) {
    return (
        <section
            className={cn(
                'flex flex-col gap-3.5 rounded-2xl border bg-surface p-5',
                danger ? 'border-expense/40' : 'border-line',
            )}
        >
            <div>
                <h2 className={cn('font-display text-xl font-semibold', danger && 'text-expense')}>{title}</h2>
                {lead && <p className="mt-0.5 text-sm text-muted">{lead}</p>}
            </div>
            {children}
        </section>
    );
}

function Feedback({ error, success }: { error?: string | null; success?: string | null }) {
    if (error) {
        return (
            <p role="alert" className={errorAlertClass}>
                {error}
            </p>
        );
    }
    if (success) {
        return (
            <p role="status" className={successAlertClass}>
                {success}
            </p>
        );
    }
    return null;
}

/** Campo para confirmar quem é: a senha, ou o e-mail digitado em conta só do Google. */
function IdentityField({ user, value, onChange }: { user: AuthUser; value: string; onChange: (v: string) => void }) {
    return user.hasPassword ? (
        <label className={labelClass}>
            Sua senha atual
            <input
                type="password"
                autoComplete="current-password"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={inputClass}
            />
        </label>
    ) : (
        <label className={labelClass}>
            Digite seu e-mail atual para confirmar
            <input
                type="email"
                autoComplete="off"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={user.email}
                className={inputClass}
            />
        </label>
    );
}

const identity = (user: AuthUser, value: string) =>
    user.hasPassword ? { password: value } : { confirmEmail: value.trim() };

// ─── Dados ──────────────────────────────────────────────────────────────────

function ProfileCard({ user }: { user: AuthUser }) {
    const update = useUpdateProfile();
    const [name, setName] = useState(user.name);
    const [salaryDay, setSalaryDay] = useState(user.salaryDay ? String(user.salaryDay) : '');
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const changed = name.trim() !== user.name || (salaryDay ? Number(salaryDay) : null) !== user.salaryDay;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const day = salaryDay.trim() ? Number(salaryDay) : null;
        if (name.trim().length < 2) return setError('Informe seu nome.');
        if (day !== null && (!Number.isInteger(day) || day < 1 || day > 28)) {
            return setError('O dia do salário vai de 1 a 28.');
        }
        setError(null);
        update.mutate({ name: name.trim(), salaryDay: day }, { onSuccess: () => setSaved(true) });
    }

    return (
        <Card title="Seus dados">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                <fieldset disabled={update.isPending} className="flex flex-col gap-3.5">
                    <label className={labelClass}>
                        Nome
                        <input
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setSaved(false);
                            }}
                            autoComplete="name"
                            maxLength={100}
                            className={inputClass}
                        />
                    </label>
                    <label className={labelClass}>
                        <span>
                            Dia em que recebe o salário <span className="font-normal text-muted">(opcional)</span>
                        </span>
                        <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={28}
                            value={salaryDay}
                            onChange={(e) => {
                                setSalaryDay(e.target.value);
                                setSaved(false);
                            }}
                            placeholder="Ex.: 5"
                            className={cn(inputClass, 'max-w-[160px]')}
                        />
                        <span className="text-[13px] font-normal text-muted">
                            A Previsão conta o mês a partir desse dia. Do 1 ao 28.
                        </span>
                    </label>
                    <Feedback
                        error={error ?? (update.error ? getErrorMessage(update.error, 'Não foi possível salvar') : null)}
                        success={saved && !changed ? 'Dados salvos.' : null}
                    />
                    <button type="submit" disabled={!changed} className={cn(primaryButtonClass, 'self-start px-6 disabled:opacity-50')}>
                        {update.isPending ? 'Salvando…' : 'Salvar'}
                    </button>
                </fieldset>
            </form>
        </Card>
    );
}

// ─── Senha ──────────────────────────────────────────────────────────────────

function PasswordCard({ hasPassword }: { hasPassword: boolean }) {
    const change = useChangePassword();
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (hasPassword && !current) return setError('Informe a senha atual.');
        if (next.length < 8) return setError('A nova senha precisa de pelo menos 8 caracteres.');
        if (next !== confirm) return setError('A confirmação não é igual à nova senha.');
        setError(null);
        change.mutate(
            { ...(hasPassword && { currentPassword: current }), newPassword: next },
            {
                onSuccess: () => {
                    setDone(true);
                    setCurrent('');
                    setNext('');
                    setConfirm('');
                },
            },
        );
    }

    return (
        <Card
            title={hasPassword ? 'Senha' : 'Criar senha'}
            lead={
                hasPassword
                    ? 'Ao trocar, os outros aparelhos saem da conta. Este continua conectado.'
                    : 'Sua conta entra pelo Google. Crie uma senha para entrar também com e-mail e senha.'
            }
        >
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={change.isPending} className="flex flex-col gap-3.5">
                    {hasPassword && (
                        <label className={labelClass}>
                            Senha atual
                            <input
                                type="password"
                                autoComplete="current-password"
                                value={current}
                                onChange={(e) => setCurrent(e.target.value)}
                                className={inputClass}
                            />
                        </label>
                    )}
                    <div className="grid gap-3.5 sm:grid-cols-2">
                        <label className={labelClass}>
                            Nova senha
                            <input
                                type="password"
                                autoComplete="new-password"
                                value={next}
                                onChange={(e) => {
                                    setNext(e.target.value);
                                    setDone(false);
                                }}
                                className={inputClass}
                            />
                        </label>
                        <label className={labelClass}>
                            Repita a nova senha
                            <input
                                type="password"
                                autoComplete="new-password"
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                className={inputClass}
                            />
                        </label>
                    </div>
                    <Feedback
                        error={error ?? (change.error ? getErrorMessage(change.error, 'Não foi possível trocar a senha') : null)}
                        success={
                            done
                                ? hasPassword
                                    ? 'Senha alterada. Os outros aparelhos foram desconectados.'
                                    : 'Senha criada. Agora você entra também com e-mail e senha.'
                                : null
                        }
                    />
                    <button type="submit" className={cn(primaryButtonClass, 'self-start px-6')}>
                        {change.isPending ? 'Salvando…' : hasPassword ? 'Trocar senha' : 'Criar senha'}
                    </button>
                </fieldset>
            </form>
        </Card>
    );
}

// ─── E-mail ─────────────────────────────────────────────────────────────────

function EmailCard({ user }: { user: AuthUser }) {
    const request = useRequestEmailChange();
    const [open, setOpen] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [error, setError] = useState<string | null>(null);

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) return setError('Informe um e-mail válido.');
        if (!confirmation.trim()) {
            return setError(user.hasPassword ? 'Informe sua senha atual.' : 'Digite seu e-mail atual para confirmar.');
        }
        setError(null);
        request.mutate(
            { newEmail: newEmail.trim(), ...identity(user, confirmation) },
            { onSuccess: () => setConfirmation('') },
        );
    }

    return (
        <Card
            title="E-mail"
            lead={
                <>
                    Você entra com <b className="font-semibold text-ink">{user.email}</b>.
                </>
            }
        >
            {request.isSuccess ? (
                <div className="flex flex-col gap-2">
                    <Feedback success={request.data.message} />
                    <p className="text-sm text-muted">
                        Até confirmar, nada muda. Depois de confirmar, entre de novo com o endereço novo.
                    </p>
                </div>
            ) : !open ? (
                <button type="button" onClick={() => setOpen(true)} className={secondaryButtonClass}>
                    Trocar e-mail
                </button>
            ) : (
                <form onSubmit={handleSubmit} noValidate>
                    <fieldset disabled={request.isPending} className="flex flex-col gap-3.5">
                        <label className={labelClass}>
                            Novo e-mail
                            <input
                                type="email"
                                autoComplete="email"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                className={inputClass}
                            />
                        </label>
                        <IdentityField user={user} value={confirmation} onChange={setConfirmation} />
                        <p className="text-[13px] text-muted">
                            Enviamos um link para o e-mail novo; ele só passa a valer quando você abrir o link. O endereço
                            atual recebe um aviso.
                        </p>
                        <Feedback
                            error={error ?? (request.error ? getErrorMessage(request.error, 'Não foi possível pedir a troca') : null)}
                        />
                        <div className="flex flex-wrap gap-2">
                            <button type="submit" className={cn(primaryButtonClass, 'px-6')}>
                                {request.isPending ? 'Enviando…' : 'Enviar link de confirmação'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setOpen(false);
                                    setError(null);
                                }}
                                className="h-11 rounded-xl px-4 font-medium text-muted hover:text-ink"
                            >
                                Cancelar
                            </button>
                        </div>
                    </fieldset>
                </form>
            )}
        </Card>
    );
}

// ─── Aparelhos ──────────────────────────────────────────────────────────────

function SessionsCard() {
    const revoke = useRevokeOtherSessions();
    const revoked = revoke.data?.revoked;

    return (
        <Card
            title="Aparelhos conectados"
            lead="Esqueceu a conta aberta em outro computador ou celular? Saia de todos os outros de uma vez; este continua conectado."
        >
            <Feedback
                error={revoke.error ? getErrorMessage(revoke.error, 'Não foi possível sair dos outros aparelhos') : null}
                success={
                    revoked === undefined
                        ? null
                        : revoked === 0
                            ? 'Nenhum outro aparelho estava conectado.'
                            : `Pronto: ${revoked === 1 ? '1 aparelho saiu' : `${revoked} aparelhos saíram`} da conta.`
                }
            />
            <button type="button" onClick={() => revoke.mutate()} disabled={revoke.isPending} className={secondaryButtonClass}>
                {revoke.isPending ? 'Saindo…' : 'Sair dos outros aparelhos'}
            </button>
        </Card>
    );
}

// ─── Seus dados ─────────────────────────────────────────────────────────────

function ExportCard() {
    const exporter = useExportData();
    const busy = exporter.isPending ? exporter.variables : null;

    return (
        <Card
            title="Baixar meus dados"
            lead="Uma cópia de tudo o que você registrou no Capiconta, para guardar ou levar para outro lugar."
        >
            <Feedback error={exporter.error ? getErrorMessage(exporter.error, 'Não foi possível gerar o arquivo') : null} />
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => exporter.mutate('csv')}
                    disabled={exporter.isPending}
                    className={secondaryButtonClass}
                >
                    {busy === 'csv' ? 'Gerando…' : 'Lançamentos em planilha (CSV)'}
                </button>
                <button
                    type="button"
                    onClick={() => exporter.mutate('json')}
                    disabled={exporter.isPending}
                    className={secondaryButtonClass}
                >
                    {busy === 'json' ? 'Gerando…' : 'Tudo, em JSON'}
                </button>
            </div>
            <p className="text-[13px] text-muted">
                A planilha abre no Excel e no Google Planilhas. O JSON tem tudo: contas, cartões, lançamentos, contas fixas,
                holerite, orçamentos, metas, dívidas e investimentos.
            </p>
        </Card>
    );
}

// ─── Excluir ────────────────────────────────────────────────────────────────

function DeleteCard({ user }: { user: AuthUser }) {
    const remove = useDeleteAccount();
    const [open, setOpen] = useState(false);
    const [confirmation, setConfirmation] = useState('');
    const [understood, setUnderstood] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!confirmation.trim()) {
            return setError(user.hasPassword ? 'Informe sua senha atual.' : 'Digite seu e-mail atual para confirmar.');
        }
        if (!understood) return setError('Marque que você entende que não dá para desfazer.');
        setError(null);
        remove.mutate(identity(user, confirmation));
    }

    return (
        <Card
            title="Excluir conta"
            danger
            lead="Apaga a conta e tudo o que está nela: contas, cartões, lançamentos, contas fixas, dívidas, metas, orçamentos e investimentos. Não dá para desfazer."
        >
            {!open ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="h-11 self-start rounded-xl border border-expense/50 px-4 font-medium text-expense hover:bg-danger-bg"
                >
                    Excluir minha conta
                </button>
            ) : (
                <form onSubmit={handleSubmit} noValidate>
                    <fieldset disabled={remove.isPending} className="flex flex-col gap-3.5">
                        <IdentityField user={user} value={confirmation} onChange={setConfirmation} />
                        <label className="flex min-h-11 items-start gap-2.5 text-[15px]">
                            <input
                                type="checkbox"
                                checked={understood}
                                onChange={(e) => setUnderstood(e.target.checked)}
                                className="mt-1 size-5 accent-expense"
                            />
                            Entendo que todos os meus dados serão apagados e que isso não pode ser desfeito.
                        </label>
                        <Feedback
                            error={error ?? (remove.error ? getErrorMessage(remove.error, 'Não foi possível excluir a conta') : null)}
                        />
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="submit"
                                className="h-11 rounded-xl bg-expense px-5 font-semibold text-white disabled:opacity-50"
                            >
                                {remove.isPending ? 'Excluindo…' : 'Excluir conta para sempre'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setOpen(false);
                                    setError(null);
                                    setConfirmation('');
                                    setUnderstood(false);
                                }}
                                className="h-11 rounded-xl px-4 font-medium text-muted hover:text-ink"
                            >
                                Cancelar
                            </button>
                        </div>
                    </fieldset>
                </form>
            )}
        </Card>
    );
}