'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import {
    useAccounts,
    useCreateAccount,
    useDeleteAccount,
    useUpdateAccount,
} from '@/hooks/accounts/use-accounts';
import { formatAmountInput, formatBRL, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import {
    ACCOUNT_TYPE_LABEL,
    MONEY_ACCOUNT_TYPES,
    isCardAccount,
    isInvestmentAccount,
    type Account,
    type MoneyAccountType,
} from '@/core/domain/account/account.types';

type Editing = { account: Account | null } | null;

export function AccountsSection() {
    const accounts = useAccounts(true);
    const [editing, setEditing] = useState<Editing>(null);

    // Cartões têm tela própria (Cartões)
    const moneyAccounts = accounts.data?.filter((a) => !isCardAccount(a)) ?? [];
    const active = moneyAccounts.filter((a) => !a.archived);
    const archived = moneyAccounts.filter((a) => a.archived);
    const total = active.reduce((sum, a) => sum + Number(a.balance), 0);

    return (
        <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[15px] text-muted">
                    Saldo somado das contas ativas:{' '}
                    <b className="font-semibold text-ink">{formatBRL(total)}</b>
                    <span className="block text-[13px]">Cartões de crédito ficam na tela Cartões.</span>
                </p>
                <button
                    type="button"
                    onClick={() => setEditing({ account: null })}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
                >
                    <Plus className="size-5" aria-hidden />
                    Nova conta
                </button>
            </div>

            {accounts.isLoading && <p className="text-muted">Carregando…</p>}
            {accounts.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(accounts.error, 'Não foi possível carregar as contas')}
                </p>
            )}

            {active.length > 0 && (
                <ul className="rounded-2xl border border-line bg-surface px-[18px] py-1.5">
                    {active.map((a) => (
                        <AccountRow key={a.id} account={a} onEdit={() => setEditing({ account: a })} />
                    ))}
                </ul>
            )}

            {archived.length > 0 && (
                <details className="rounded-2xl border border-line bg-surface px-[18px] py-3">
                    <summary className="cursor-pointer text-[15px] font-medium text-muted">
                        Arquivadas ({archived.length})
                    </summary>
                    <ul className="mt-2">
                        {archived.map((a) => (
                            <AccountRow key={a.id} account={a} onEdit={() => setEditing({ account: a })} />
                        ))}
                    </ul>
                </details>
            )}

            {editing && (
                <AccountDialog
                    key={editing.account?.id ?? 'new'}
                    account={editing.account}
                    onClose={() => setEditing(null)}
                />
            )}
        </section>
    );
}

function AccountRow({ account, onEdit }: { account: Account; onEdit: () => void }) {
    // A conta de investimentos é cuidada pela tela de Investimentos (o saldo vem das aplicações)
    if (isInvestmentAccount(account)) {
        return (
            <li className="border-t border-divider first:border-t-0">
                <Link
                    href="/investimentos"
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left hover:text-brand"
                >
                    <span className={cn(account.archived && 'text-muted')}>
                        {account.name}
                        <span className="block text-[13px] text-muted">{ACCOUNT_TYPE_LABEL[account.type]} · ver em Investimentos</span>
                    </span>
                    <span className="font-medium whitespace-nowrap tabular-nums">{formatBRL(account.balance)}</span>
                </Link>
            </li>
        );
    }
    return (
        <li className="border-t border-divider first:border-t-0">
            <button
                type="button"
                onClick={onEdit}
                className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left hover:text-brand"
            >
                <span className={cn(account.archived && 'text-muted')}>
                    {account.name}
                    <span className="block text-[13px] text-muted">{ACCOUNT_TYPE_LABEL[account.type]}</span>
                </span>
                <span className="font-medium whitespace-nowrap tabular-nums">{formatBRL(account.balance)}</span>
            </button>
        </li>
    );
}

/** Também usado no onboarding (/comecar), para adicionar contas. */
export function AccountDialog({ account, onClose }: { account: Account | null; onClose: () => void }) {
    const isEdit = account !== null;
    const [name, setName] = useState(account?.name ?? '');
    const [type, setType] = useState<MoneyAccountType>(
        account && !isCardAccount(account) ? (account.type as MoneyAccountType) : 'CHECKING',
    );
    const [initialBalance, setInitialBalance] = useState(
        account ? formatAmountInput(account.initialBalance) : '',
    );
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const create = useCreateAccount();
    const update = useUpdateAccount();
    const remove = useDeleteAccount();
    const busy = create.isPending || update.isPending || remove.isPending;
    const mutationError = create.error ?? update.error ?? remove.error;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const balance = initialBalance.trim() ? parseBRL(initialBalance) : 0;

        if (!name.trim()) return setFormError('Informe o nome da conta.');
        if (balance === null) return setFormError('Saldo inicial inválido.');
        setFormError(null);

        const input = { name: name.trim(), type, initialBalance: balance };
        if (isEdit) update.mutate({ id: account.id, input }, { onSuccess: onClose });
        else create.mutate(input, { onSuccess: onClose });
    }

    return (
        <Dialog open title={isEdit ? 'Editar conta' : 'Nova conta'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    <label className={labelClass}>
                        Nome
                        <input
                            data-autofocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex.: Nubank, Carteira, Poupança"
                            maxLength={60}
                            className={inputClass}
                        />
                    </label>

                    <label className={labelClass}>
                        Tipo
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value as MoneyAccountType)}
                            className={cn(inputClass, 'px-2')}
                        >
                            {MONEY_ACCOUNT_TYPES.map((value) => (
                                <option key={value} value={value}>
                                    {ACCOUNT_TYPE_LABEL[value]}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className={labelClass}>
                        Saldo inicial
                        <input
                            inputMode="decimal"
                            value={initialBalance}
                            onChange={(e) => setInitialBalance(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(initialBalance);
                                if (value !== null) setInitialBalance(formatAmountInput(value));
                            }}
                            placeholder="0,00"
                            className={inputClass}
                        />
                        <span className="text-[13px] font-normal text-muted">
                            Quanto havia na conta quando você começou a usar o app. Pode ser negativo, como no
                            cheque especial. O saldo atual é calculado somando os lançamentos.
                        </span>
                    </label>

                    {isEdit && (
                        <p className="text-sm text-muted">
                            Saldo atual: <b className="font-semibold text-ink">{formatBRL(account.balance)}</b>
                        </p>
                    )}

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {busy ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Criar conta'}
                    </button>

                    {isEdit && (
                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    update.mutate(
                                        { id: account.id, input: { archived: !account.archived } },
                                        { onSuccess: onClose },
                                    )
                                }
                                className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                            >
                                {account.archived ? 'Reativar conta' : 'Arquivar conta'}
                            </button>

                            {confirmDelete ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                    <span className="flex-1">Excluir a conta? Só funciona se ela não tiver lançamentos.</span>
                                    <button type="button" onClick={() => setConfirmDelete(false)} className="h-10 rounded-lg px-3 hover:bg-surface/60">
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => remove.mutate(account.id, { onSuccess: onClose })}
                                        className="h-10 rounded-lg bg-expense px-3 font-semibold text-white"
                                    >
                                        Excluir
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(true)}
                                    className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                                >
                                    Excluir conta
                                </button>
                            )}
                        </div>
                    )}
                </fieldset>
            </form>
        </Dialog>
    );
}