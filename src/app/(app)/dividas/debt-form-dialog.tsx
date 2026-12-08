'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCategories } from '@/hooks/categories/use-categories';
import { useCreateDebt, useDebt, useDeleteDebt, useUpdateDebt } from '@/hooks/debts/use-debts';
import { formatAmountInput, formatBRL, parseBRL } from '@/lib/format';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import {
    DEBT_KIND_LABEL,
    type DebtDetail,
    type DebtInput,
    type DebtKind,
} from '@/core/domain/debt/debt.types';

const selectClass = cn(inputClass, 'px-2');

interface Props {
    /** null = nova dívida */
    debtId: string | null;
    onClose: () => void;
    onCreated: (id: string) => void;
}

/** Carrega a dívida (na edição) antes de montar o formulário com os valores dela. */
export function DebtFormDialog({ debtId, onClose, onCreated }: Props) {
    const existing = useDebt(debtId);

    if (debtId && !existing.data) {
        return (
            <Dialog open title="Editar dívida" onClose={onClose}>
                <p className="text-muted">{existing.isError ? 'Não foi possível carregar a dívida.' : 'Carregando…'}</p>
            </Dialog>
        );
    }

    return <DebtForm debt={existing.data ?? null} onClose={onClose} onCreated={onCreated} />;
}

function annualFromMonthly(percent: number) {
    return (Math.pow(1 + percent / 100, 12) - 1) * 100;
}

function DebtForm({
    debt,
    onClose,
    onCreated,
}: {
    debt: DebtDetail | null;
    onClose: () => void;
    onCreated: (id: string) => void;
}) {
    const isEdit = debt !== null;
    const money = (v: string | null | undefined) => (v ? formatAmountInput(v) : '');

    const [name, setName] = useState(debt?.name ?? '');
    const [kind, setKind] = useState<DebtKind>(debt?.kind ?? 'PERSONAL_LOAN');
    const [creditor, setCreditor] = useState(debt?.creditor ?? '');
    const [balance, setBalance] = useState(money(debt?.currentBalance));
    const [original, setOriginal] = useState(money(debt?.originalAmount));
    const [rate, setRate] = useState(debt ? debt.monthlyRate.replace('.', ',') : '');
    const [installment, setInstallment] = useState(money(debt?.installmentAmount));
    const [total, setTotal] = useState(debt?.totalInstallments?.toString() ?? '');
    const [remaining, setRemaining] = useState(debt?.remainingInstallments?.toString() ?? '');
    const [dueDay, setDueDay] = useState(debt?.dueDay.toString() ?? '');
    const [firstDueDate, setFirstDueDate] = useState(debt?.firstDueDate ?? '');
    const [accountId, setAccountId] = useState(debt?.account?.id ?? '');
    const [categoryId, setCategoryId] = useState(debt?.category?.id ?? '');
    const [notes, setNotes] = useState(debt?.notes ?? '');
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const accounts = useAccounts();
    const categories = useCategories('EXPENSE');
    const create = useCreateDebt();
    const update = useUpdateDebt();
    const remove = useDeleteDebt();
    const busy = create.isPending || update.isPending || remove.isPending;
    const mutationError = create.error ?? update.error ?? remove.error;

    const ratePercent = parseBRL(rate);
    const annual = ratePercent !== null && ratePercent >= 0 ? annualFromMonthly(ratePercent) : null;

    const blurMoney = (value: string, set: (v: string) => void) => () => {
        const parsed = parseBRL(value);
        if (parsed !== null) set(formatAmountInput(parsed));
    };

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const currentBalance = parseBRL(balance);
        const originalAmount = original.trim() ? parseBRL(original) : undefined;
        const installmentAmount = parseBRL(installment);
        const day = Number(dueDay);
        const totalN = total.trim() ? Number(total) : null;
        const remainingN = remaining.trim() ? Number(remaining) : null;

        if (!name.trim()) return setFormError('Informe o nome da dívida.');
        if (currentBalance === null || currentBalance < 0) return setFormError('Informe o saldo devedor.');
        if (originalAmount === null) return setFormError('Valor de referência inválido.');
        if (ratePercent === null || ratePercent < 0 || ratePercent > 100) return setFormError('Juros ao mês entre 0 e 100%.');
        if (installmentAmount === null || installmentAmount <= 0) return setFormError('Informe o valor da parcela (ou do mínimo).');
        if (!Number.isInteger(day) || day < 1 || day > 31) return setFormError('O dia do vencimento vai de 1 a 31.');
        if (totalN !== null && (!Number.isInteger(totalN) || totalN < 1)) return setFormError('Total de parcelas inválido.');
        if (remainingN !== null && (!Number.isInteger(remainingN) || remainingN < 0)) return setFormError('Parcelas restantes inválidas.');
        if (totalN !== null && remainingN !== null && remainingN > totalN) {
            return setFormError('As parcelas restantes não podem passar do total.');
        }
        setFormError(null);

        const input: DebtInput = {
            name: name.trim(),
            kind,
            creditor: creditor.trim() || null,
            currentBalance,
            ...(originalAmount !== undefined && { originalAmount }),
            monthlyRate: ratePercent,
            installmentAmount,
            totalInstallments: totalN,
            remainingInstallments: remainingN,
            dueDay: day,
            firstDueDate: firstDueDate || null,
            notes: notes.trim() || null,
            accountId: accountId || null,
            // Em branco na criação: o backend usa a categoria "Dívidas"
            ...(categoryId ? { categoryId } : isEdit ? {} : {}),
        };

        if (isEdit) update.mutate({ id: debt.id, input }, { onSuccess: onClose });
        else
            create.mutate(input, {
                onSuccess: (created) => {
                    onCreated(created.id);
                    onClose();
                },
            });
    }

    return (
        <Dialog open title={isEdit ? 'Editar dívida' : 'Nova dívida'} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    <label className={labelClass}>
                        Nome
                        <input
                            data-autofocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex.: Empréstimo pessoal, Cartão Roxo"
                            maxLength={80}
                            className={inputClass}
                        />
                    </label>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Tipo
                            <select value={kind} onChange={(e) => setKind(e.target.value as DebtKind)} className={selectClass}>
                                {Object.entries(DEBT_KIND_LABEL).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className={labelClass}>
                            <span>Credor <span className="font-normal text-muted">(opcional)</span></span>
                            <input value={creditor} onChange={(e) => setCreditor(e.target.value)} placeholder="Banco, financeira" maxLength={80} className={inputClass} />
                        </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Saldo devedor hoje
                            <input inputMode="decimal" value={balance} onChange={(e) => setBalance(e.target.value)} onBlur={blurMoney(balance, setBalance)} placeholder="0,00" className={inputClass} />
                            {debt && debt.paymentsCount > 0 && (
                                <span className="text-[13px] font-normal text-muted">
                                    Mudar o saldo registra um ajuste no histórico de pagamentos.
                                </span>
                            )}
                        </label>
                        <label className={labelClass}>
                            Juros ao mês (%)
                            <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="Ex.: 4,5" className={inputClass} />
                        </label>
                    </div>
                    {annual !== null && (
                        <p className="-mt-2 text-[13px] text-muted">
                            Equivale a cerca de <b className="font-semibold text-ink">{annual.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% ao ano</b>.
                        </p>
                    )}
                    {isEdit && (
                        <p className="-mt-2 text-[13px] text-muted">
                            Corrija o saldo pelo extrato do banco quando precisar. Se a taxa mudar, é só atualizar aqui.
                        </p>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Parcela (ou mínimo)
                            <input inputMode="decimal" value={installment} onChange={(e) => setInstallment(e.target.value)} onBlur={blurMoney(installment, setInstallment)} placeholder="0,00" className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Dia do vencimento
                            <input type="number" inputMode="numeric" min={1} max={31} value={dueDay} onChange={(e) => setDueDay(e.target.value)} placeholder="Ex.: 15" className={inputClass} />
                        </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            <span>Total de parcelas <span className="font-normal text-muted">(opcional)</span></span>
                            <input type="number" inputMode="numeric" min={1} value={total} onChange={(e) => setTotal(e.target.value)} placeholder="Ex.: 24" className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Faltam pagar
                            <input type="number" inputMode="numeric" min={0} value={remaining} onChange={(e) => setRemaining(e.target.value)} placeholder="Ex.: 17" className={inputClass} />
                        </label>
                    </div>

                    <details className="rounded-xl border border-line px-3.5 py-2.5" open={Boolean(original || firstDueDate || notes)}>
                        <summary className="cursor-pointer text-sm font-medium">Mais opções</summary>
                        <div className="mt-3 flex flex-col gap-3.5">
                            <label className={labelClass}>
                                Valor de referência para o progresso
                                <input inputMode="decimal" value={original} onChange={(e) => setOriginal(e.target.value)} onBlur={blurMoney(original, setOriginal)} placeholder="Padrão: saldo de hoje" className={inputClass} />
                                <span className="text-[13px] font-normal text-muted">Ex.: o valor contratado. A barra mostra quanto já foi abatido dele.</span>
                            </label>
                            <label className={labelClass}>
                                <span>Carência: 1ª parcela em <span className="font-normal text-muted">(opcional)</span></span>
                                <input type="date" value={firstDueDate} onChange={(e) => setFirstDueDate(e.target.value)} className={inputClass} />
                            </label>
                            <label className={labelClass}>
                                Observações
                                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={1000} placeholder="Nº do contrato, condições do acordo…" className="w-full rounded-[10px] border border-field bg-surface px-3.5 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-brand" />
                            </label>
                        </div>
                    </details>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            Paga com
                            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={selectClass}>
                                <option value="">Escolher na hora</option>
                                {accounts.data?.map((a) => (
                                    <option key={a.id} value={a.id}>{a.name}</option>
                                ))}
                            </select>
                        </label>
                        <label className={labelClass}>
                            Categoria
                            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectClass}>
                                {!isEdit && <option value="">Dívidas (padrão)</option>}
                                {isEdit && !categoryId && <option value="">Sem categoria</option>}
                                {categories.data?.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {busy ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Cadastrar dívida'}
                    </button>

                    {isEdit &&
                        (debt.paymentsCount > 0 ? (
                            <p className="text-center text-[13px] text-muted">
                                Com pagamentos registrados ({formatBRL(debt.payments.reduce((s, p) => s + Number(p.amount), 0))}), a dívida não pode ser excluída.
                            </p>
                        ) : confirmDelete ? (
                            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                <span className="flex-1">Excluir esta dívida?</span>
                                <button type="button" onClick={() => setConfirmDelete(false)} className="h-10 rounded-lg px-3 hover:bg-surface/60">
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remove.mutate(debt.id, { onSuccess: onClose })}
                                    className="h-10 rounded-lg bg-expense px-3 font-semibold text-white"
                                >
                                    Excluir
                                </button>
                            </div>
                        ) : (
                            <button type="button" onClick={() => setConfirmDelete(true)} className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg">
                                Excluir dívida
                            </button>
                        ))}
                </fieldset>
            </form>
        </Dialog>
    );
}