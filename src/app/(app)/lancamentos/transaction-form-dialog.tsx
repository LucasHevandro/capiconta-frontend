'use client';

import { useState, type FormEvent } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { PayslipBreakdown } from '@/components/payslip-breakdown';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCards } from '@/hooks/cards/use-cards';
import { useCategories } from '@/hooks/categories/use-categories';
import {
    useCreateTransaction,
    useDeleteTransaction,
    useTransactionSuggestions,
    useUpdateTransaction,
} from '@/hooks/transactions/use-transactions';
import {
    formatAmountInput,
    formatBRL,
    formatDayMonth,
    monthLabel,
    parseBRL,
    shiftMonth,
    todayISO,
} from '@/lib/format';
import { dayInMonth, dueDateForInvoice, invoiceMonthFor, splitInstallments } from '@/lib/card-invoice';
import { cn, getErrorMessage } from '@/lib/utils';
import { changedFields } from '@/lib/transaction-changes';
import {
    errorAlertClass,
    inputClass,
    labelClass,
    primaryButtonClass,
} from '@/lib/form-styles';
import { isCardAccount } from '@/core/domain/account/account.types';
import { AccountOptions } from '@/components/account-options';
import type { QuickDraft } from '@/lib/quick-entry';
import { QuickEntry } from './quick-entry';
import type {
    Transaction,
    TransactionInput,
    TransactionScope,
    TransactionType,
} from '@/core/domain/transaction/transaction.types';

const TYPES: { value: TransactionType; label: string; active: string }[] = [
    { value: 'EXPENSE', label: 'Saída', active: 'border-2 border-expense bg-danger-bg text-expense-ink' },
    { value: 'INCOME', label: 'Entrada', active: 'border-2 border-income bg-info-bg text-info-ink' },
    { value: 'TRANSFER', label: 'Transferência', active: 'border-2 border-brand-strong bg-brand-soft text-brand-strong' },
];

const INSTALLMENT_OPTIONS = Array.from({ length: 24 }, (_, i) => i + 1);

const selectClass = cn(inputClass, 'px-2');

interface Props {
    open: boolean;
    /** null = novo lançamento */
    transaction: Transaction | null;
    onClose: () => void;
    /** Conta ou cartão já escolhido ao abrir (ex.: "Nova compra" na tela Cartões) */
    defaultAccountId?: string;
}

/** Soma meses a uma data mantendo o dia: ("2027-01-31", 1) → "2027-02-28" */
function shiftDate(date: string, months: number) {
    return dayInMonth(shiftMonth(date.slice(0, 7), months), Number(date.slice(8, 10)));
}

export function TransactionFormDialog({ open, transaction, onClose, defaultAccountId }: Props) {
    const isEdit = transaction !== null;
    // Lançamentos criados por outra tela só mudam por ela
    const payslip = transaction?.payslip ?? null;
    const readOnlyReason = transaction?.isDebtPayment
        ? 'Este lançamento é um pagamento de dívida. Para alterar ou estornar, use a tela de Dívidas.'
        : transaction?.isGoalContribution
            ? 'Este lançamento é um aporte ou retirada de meta. Para desfazer, use o histórico da meta em Metas.'
            : payslip
                ? 'Este lançamento é o líquido do salário com holerite. Para corrigir, desmarque o recebimento em Contas fixas e receba de novo.'
                : null;
    const readOnly = readOnlyReason !== null;
    const installment = transaction?.installment ?? null;

    const [type, setType] = useState<TransactionType>(transaction?.type ?? 'EXPENSE');
    const [amount, setAmount] = useState(transaction ? formatAmountInput(transaction.amount) : '');
    const [description, setDescription] = useState(transaction?.description ?? '');
    const [date, setDate] = useState(transaction?.date ?? todayISO());
    const [accountId, setAccountId] = useState(transaction?.account.id ?? defaultAccountId ?? '');
    const [destinationAccountId, setDestinationAccountId] = useState(
        transaction?.destinationAccount?.id ?? '',
    );
    const [categoryId, setCategoryId] = useState(transaction?.category?.id ?? '');
    const [paid, setPaid] = useState(transaction?.paid ?? true);
    const [notes, setNotes] = useState(transaction?.notes ?? '');
    const [installments, setInstallments] = useState(1);
    const [paidInstallments, setPaidInstallments] = useState(0);
    // "Parcelas que já passaram" só aparece quando pedido: é raro e alongava o formulário no celular
    const [showPastInstallments, setShowPastInstallments] = useState(false);
    const [applyToGroup, setApplyToGroup] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [savedCount, setSavedCount] = useState(0);

    const kind = type === 'INCOME' ? 'INCOME' : 'EXPENSE';
    const accounts = useAccounts(true);
    const cards = useCards(true);
    const categories = useCategories(kind);
    // Lançamento rápido (só ao criar): todas as categorias e o histórico do que se repete
    const allCategories = useCategories(undefined);
    const suggestions = useTransactionSuggestions(open && !isEdit);

    const create = useCreateTransaction();
    const update = useUpdateTransaction();
    const remove = useDeleteTransaction();
    const saving = create.isPending || update.isPending;

    // Contas ativas + a conta arquivada que o lançamento editado já usa
    const accountOptions =
        accounts.data?.filter(
            (a) =>
                !a.archived ||
                a.id === transaction?.account.id ||
                a.id === transaction?.destinationAccount?.id,
        ) ?? [];
    // Cartão não é origem de transferência (pagar fatura = transferir da conta PARA o cartão)
    const originOptions =
        type === 'TRANSFER' ? accountOptions.filter((a) => !isCardAccount(a)) : accountOptions;
    const effectiveAccountId = originOptions.some((a) => a.id === accountId)
        ? accountId
        : (originOptions[0]?.id ?? '');

    const origin = originOptions.find((a) => a.id === effectiveAccountId) ?? null;
    const originIsCard = type !== 'TRANSFER' && isCardAccount(origin);
    const card = originIsCard ? cards.data?.find((c) => c.id === effectiveAccountId) : undefined;
    const destination = accountOptions.find((a) => a.id === destinationAccountId) ?? null;
    const canSplit = !isEdit && originIsCard && type === 'EXPENSE';
    const splitCount = canSplit ? installments : 1;

    // Categorias ativas do tipo + a categoria arquivada que o lançamento editado já usa
    const categoryOptions = [...(categories.data ?? [])];
    if (
        transaction?.category &&
        transaction.category.kind === kind &&
        !categoryOptions.some((c) => c.id === transaction.category!.id)
    ) {
        categoryOptions.unshift({
            ...transaction.category,
            icon: null,
            archived: true,
            createdAt: '',
            transactionCount: 0,
        });
    }

    // Prévia de parcelas e da fatura em que a compra cai
    const amountValue = parseBRL(amount);
    const firstCreated = Math.min(paidInstallments, splitCount - 1) + 1;
    const firstDate = shiftDate(date, firstCreated - 1);
    const firstInvoice = card && date ? invoiceMonthFor(firstDate, card) : null;
    const lastInvoice = firstInvoice ? shiftMonth(firstInvoice, splitCount - firstCreated) : null;
    const split = amountValue && amountValue > 0 && splitCount > 1 ? splitInstallments(amountValue, splitCount) : null;

    function changeType(next: TransactionType) {
        const nextKind = next === 'INCOME' ? 'INCOME' : 'EXPENSE';
        if (nextKind !== kind) setCategoryId('');
        if (next !== 'EXPENSE') setInstallments(1);
        setType(next);
        setFormError(null);
    }

    /** Preenche o formulário com o que o lançamento rápido entendeu; o resto fica como está. */
    function applyDraft(draft: QuickDraft) {
        const nextType = draft.type ?? type;
        const nextKind = nextType === 'INCOME' ? 'INCOME' : 'EXPENSE';
        setType(nextType);
        if (draft.amount !== undefined) setAmount(formatAmountInput(draft.amount));
        if (draft.description) setDescription(draft.description);
        if (draft.date) setDate(draft.date);
        if (draft.accountId) setAccountId(draft.accountId);
        if (draft.destinationAccountId) setDestinationAccountId(draft.destinationAccountId);
        if (draft.categoryId) setCategoryId(draft.categoryId);
        else if (nextKind !== kind) setCategoryId('');
        setInstallments(nextType === 'EXPENSE' ? (draft.installments ?? 1) : 1);
        setFormError(null);
    }

    function buildInput(): TransactionInput | null {
        const value = parseBRL(amount);
        if (value === null || value <= 0) {
            setFormError('Informe um valor maior que zero.');
            return null;
        }
        if (!description.trim()) {
            setFormError('Informe uma descrição.');
            return null;
        }
        if (!effectiveAccountId) {
            setFormError('Escolha a conta.');
            return null;
        }
        if (type === 'TRANSFER') {
            if (!destinationAccountId) {
                setFormError('Escolha a conta de destino.');
                return null;
            }
            if (destinationAccountId === effectiveAccountId) {
                setFormError('A conta de destino precisa ser diferente da de origem.');
                return null;
            }
        } else if (!categoryId) {
            setFormError('Escolha uma categoria.');
            return null;
        }
        if (splitCount > 1 && paidInstallments >= splitCount) {
            setFormError('As parcelas que já passaram precisam ser menos que o total.');
            return null;
        }

        setFormError(null);
        return {
            type,
            amount: value,
            description: description.trim(),
            date,
            paid: originIsCard ? true : paid,
            notes: notes.trim() || null,
            accountId: effectiveAccountId,
            destinationAccountId: type === 'TRANSFER' ? destinationAccountId : null,
            categoryId: type === 'TRANSFER' ? null : categoryId,
            ...(splitCount > 1 && { installments: splitCount, paidInstallments }),
        };
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>, keepOpen = false) {
        event.preventDefault();
        const input = buildInput();
        if (!input) return;

        if (isEdit) {
            const scope: TransactionScope = installment && applyToGroup ? 'group' : 'one';
            // Só o que mudou; ao aplicar às parcelas, os campos compartilhados vão sempre
            const changes = changedFields(
                input,
                transaction,
                scope === 'group' ? ['description', 'categoryId', 'notes'] : [],
            );
            if (Object.keys(changes).length === 0) return onClose();
            update.mutate({ id: transaction.id, input: changes, scope }, { onSuccess: onClose });
            return;
        }

        create.mutate(input, {
            onSuccess: () => {
                if (!keepOpen) return onClose();
                // Mantém tipo, data, conta e categoria para o próximo
                setAmount('');
                setDescription('');
                setNotes('');
                setInstallments(1);
                setPaidInstallments(0);
                setSavedCount((n) => n + 1);
                document.getElementById('tx-amount')?.focus();
            },
        });
    }

    const mutationError = create.error ?? update.error ?? remove.error;
    const paidLabel =
        type === 'INCOME' ? 'Já recebido' : type === 'TRANSFER' ? 'Já realizada' : 'Já pago';

    return (
        <Dialog
            open={open}
            title={
                originIsCard && type === 'EXPENSE'
                    ? isEdit
                        ? 'Editar compra'
                        : `Nova compra · ${origin?.name}`
                    : isEdit
                        ? 'Editar lançamento'
                        : 'Novo lançamento'
            }
            onClose={onClose}
        >
            {readOnlyReason && (
                <p className="mb-4 rounded-xl bg-tip-bg px-3.5 py-3 text-sm text-tip-ink">{readOnlyReason}</p>
            )}
            {payslip && (
                <div className="mb-4">
                    <PayslipBreakdown payslip={payslip} />
                </div>
            )}
            {installment && (
                <p className="mb-4 rounded-xl bg-brand-soft px-3.5 py-3 text-sm text-brand-strong">
                    Parcela {installment.number} de {installment.total}
                    {transaction?.invoiceMonth && ` · fatura de ${monthLabel(transaction.invoiceMonth).toLowerCase()}`}.
                    Valor e data mudam só esta parcela.
                </p>
            )}

            {!isEdit && (
                <QuickEntry
                    accounts={accounts.data ?? []}
                    categories={allCategories.data ?? []}
                    shortcuts={suggestions.data?.shortcuts ?? []}
                    history={suggestions.data?.history ?? []}
                    onApply={applyDraft}
                />
            )}

            <form onSubmit={(e) => handleSubmit(e)} noValidate>
                <fieldset disabled={readOnly || saving} className="flex flex-col gap-3.5">
                    <div role="group" aria-label="Tipo de lançamento" className="grid grid-cols-3 gap-1.5">
                        {TYPES.map((t) => (
                            <button
                                key={t.value}
                                type="button"
                                aria-pressed={type === t.value}
                                onClick={() => changeType(t.value)}
                                className={cn(
                                    'h-11 rounded-[10px] text-sm',
                                    type === t.value ? `font-semibold ${t.active}` : 'border border-field bg-surface',
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <label className={labelClass}>
                        {splitCount > 1 ? 'Valor total da compra' : 'Valor'}
                        <input
                            id="tx-amount"
                            data-autofocus
                            inputMode="decimal"
                            autoComplete="off"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            onBlur={() => {
                                const value = parseBRL(amount);
                                if (value !== null) setAmount(formatAmountInput(value));
                            }}
                            placeholder="0,00"
                            className={cn(inputClass, 'h-14 font-display text-[26px]')}
                        />
                    </label>

                    <label className={labelClass}>
                        Descrição
                        <input
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={type === 'INCOME' ? 'Ex.: Salário' : type === 'TRANSFER' ? 'Ex.: Reserva' : 'Ex.: Mercado'}
                            maxLength={120}
                            className={inputClass}
                        />
                    </label>

                    <div className="grid grid-cols-2 gap-2.5">
                        <label className={labelClass}>
                            {splitCount > 1 ? 'Data da compra' : 'Data'}
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className={inputClass}
                            />
                        </label>

                        {type !== 'TRANSFER' ? (
                            <label className={labelClass}>
                                Categoria
                                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectClass}>
                                    <option value="">Escolha…</option>
                                    {categoryOptions.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                            {c.archived ? ' (arquivada)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <span />
                        )}
                    </div>

                    <div className={cn('grid gap-2.5', (type === 'TRANSFER' || canSplit) && 'grid-cols-2')}>
                        <label className={labelClass}>
                            {type === 'TRANSFER' ? 'De' : type === 'INCOME' ? 'Recebido em' : 'Pago com'}
                            <select
                                value={effectiveAccountId}
                                onChange={(e) => setAccountId(e.target.value)}
                                className={selectClass}
                            >
                                <AccountOptions accounts={originOptions} />
                            </select>
                        </label>

                        {type === 'TRANSFER' && (
                            <label className={labelClass}>
                                Para
                                <select
                                    value={destinationAccountId}
                                    onChange={(e) => setDestinationAccountId(e.target.value)}
                                    className={selectClass}
                                >
                                    <option value="">Escolha…</option>
                                    <AccountOptions
                                        accounts={accountOptions.filter((a) => a.id !== effectiveAccountId)}
                                    />
                                </select>
                            </label>
                        )}

                        {canSplit && (
                            <label className={labelClass}>
                                Parcelas
                                <select
                                    value={installments}
                                    onChange={(e) => setInstallments(Number(e.target.value))}
                                    className={selectClass}
                                >
                                    {INSTALLMENT_OPTIONS.map((n) => (
                                        <option key={n} value={n}>
                                            {n === 1 ? 'À vista' : `${n}x`}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}
                    </div>

                    {canSplit && splitCount > 1 && !showPastInstallments && paidInstallments === 0 && (
                        <button
                            type="button"
                            onClick={() => setShowPastInstallments(true)}
                            className="self-start text-sm font-medium text-brand hover:underline"
                        >
                            A compra começou antes de você usar o app?
                        </button>
                    )}

                    {canSplit && splitCount > 1 && (showPastInstallments || paidInstallments > 0) && (
                        <label className={labelClass}>
                            <span>Parcelas que já passaram <span className="font-normal text-muted">(compra antiga)</span></span>
                            <input
                                type="number"
                                min={0}
                                max={splitCount - 1}
                                value={paidInstallments}
                                onChange={(e) =>
                                    setPaidInstallments(Math.max(0, Math.min(splitCount - 1, Number(e.target.value) || 0)))
                                }
                                className={inputClass}
                            />
                            <span className="text-[13px] font-normal text-muted">
                                Se a compra começou antes de você usar o app, informe quantas parcelas já foram pagas. Só as
                                que faltam são lançadas.
                            </span>
                        </label>
                    )}

                    {card && firstInvoice && (
                        <p className="rounded-xl bg-brand-soft px-3.5 py-3 text-sm text-brand-strong">
                            {split && (
                                <>
                                    {split.first === split.other
                                        ? `${splitCount}x de ${formatBRL(split.other)}`
                                        : `1ª de ${formatBRL(split.first)} e ${splitCount - 1}x de ${formatBRL(split.other)}`}
                                    {firstCreated > 1 && ` · lança da ${firstCreated}ª à ${splitCount}ª`}
                                    <br />
                                </>
                            )}
                            {splitCount > 1 && lastInvoice && lastInvoice !== firstInvoice
                                ? `Faturas de ${monthLabel(firstInvoice).toLowerCase()} a ${monthLabel(lastInvoice).toLowerCase()}`
                                : `Cai na fatura de ${monthLabel(firstInvoice).toLowerCase()}`}{' '}
                            (vence {formatDayMonth(dueDateForInvoice(firstInvoice, card))}).
                        </p>
                    )}

                    {type === 'TRANSFER' && isCardAccount(destination) && date && (
                        <p className="text-[13px] text-muted">
                            Conta como pagamento da fatura de {monthLabel(date.slice(0, 7)).toLowerCase()}. Para escolher
                            outra fatura, pague pela tela Cartões.
                        </p>
                    )}

                    {originIsCard ? (
                        <p className="text-[13px] text-muted">
                            Compras no cartão mexem no limite na hora. O dinheiro sai da conta quando você paga a fatura.
                        </p>
                    ) : (
                        <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
                            <input
                                type="checkbox"
                                checked={paid}
                                onChange={(e) => setPaid(e.target.checked)}
                                className="size-5 accent-brand"
                            />
                            {paidLabel}
                            {!paid && (
                                <span className="text-[13px] text-muted">
                                    (fica como previsto e não mexe no saldo)
                                </span>
                            )}
                        </label>
                    )}

                    <label className={labelClass}>
                        <span>Observação <span className="font-normal text-muted">(opcional)</span></span>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={2}
                            maxLength={500}
                            className="w-full rounded-[10px] border border-field bg-surface px-3.5 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        />
                    </label>

                    {installment && (
                        <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
                            <input
                                type="checkbox"
                                checked={applyToGroup}
                                onChange={(e) => setApplyToGroup(e.target.checked)}
                                className="size-5 accent-brand"
                            />
                            Aplicar descrição, categoria e observação às {installment.total} parcelas
                        </label>
                    )}

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    {savedCount > 0 && !isEdit && (
                        <p role="status" className="text-sm text-brand">
                            {savedCount === 1 ? '1 lançamento salvo.' : `${savedCount} lançamentos salvos.`}
                        </p>
                    )}
                </fieldset>

                {!readOnly && (
                    <div className="mt-5 flex flex-col gap-2">
                        <button type="submit" disabled={saving} className={primaryButtonClass}>
                            {saving ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Salvar'}
                        </button>

                        {!isEdit && (
                            <button
                                type="button"
                                disabled={saving}
                                onClick={(e) =>
                                    handleSubmit(e as unknown as FormEvent<HTMLFormElement>, true)
                                }
                                className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong disabled:opacity-50"
                            >
                                Salvar e lançar outro
                            </button>
                        )}

                        {isEdit &&
                            (confirmDelete ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                    <span className="w-full">
                                        {installment
                                            ? 'Excluir só esta parcela ou a compra inteira? Não dá para desfazer.'
                                            : 'Excluir este lançamento? Não dá para desfazer.'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(false)}
                                        className="h-10 rounded-lg px-3 hover:bg-surface/60"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        disabled={remove.isPending}
                                        onClick={() => remove.mutate({ id: transaction.id }, { onSuccess: onClose })}
                                        className="h-10 rounded-lg bg-expense px-3 font-semibold text-white disabled:opacity-50"
                                    >
                                        {installment ? 'Só esta parcela' : remove.isPending ? 'Excluindo…' : 'Excluir'}
                                    </button>
                                    {installment && (
                                        <button
                                            type="button"
                                            disabled={remove.isPending}
                                            onClick={() =>
                                                remove.mutate({ id: transaction.id, scope: 'group' }, { onSuccess: onClose })
                                            }
                                            className="h-10 rounded-lg bg-expense px-3 font-semibold text-white disabled:opacity-50"
                                        >
                                            Compra inteira ({installment.total}x)
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(true)}
                                    className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                                >
                                    Excluir lançamento
                                </button>
                            ))}
                    </div>
                )}
            </form>
        </Dialog>
    );
}