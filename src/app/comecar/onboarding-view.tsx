'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronLeft } from 'lucide-react';
import { useCompleteOnboarding, useMe } from '@/hooks/auth/use-auth';
import { useAccounts, useUpdateAccount } from '@/hooks/accounts/use-accounts';
import { useCards } from '@/hooks/cards/use-cards';
import { useRecurrences } from '@/hooks/recurrences/use-recurrences';
import { useDebts } from '@/hooks/debts/use-debts';
import { useGoals } from '@/hooks/goals/use-goals';
import { usePushReminders } from '@/hooks/use-push-reminders';
import { currentMonth, formatAmountInput, formatBRL, parseBRL } from '@/lib/format';
import { emergencyTarget, mainAccount, pendingSuggestions } from '@/lib/onboarding';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, primaryButtonClass } from '@/lib/form-styles';
import { ACCOUNT_TYPE_LABEL, isCardAccount } from '@/core/domain/account/account.types';
import type { Recurrence } from '@/core/domain/recurrence/recurrence.types';
import { AccountDialog } from '../(app)/configuracoes/accounts-section';
import { CardFormDialog } from '../(app)/cartoes/card-form-dialog';
import { RecurrenceFormDialog, type RecurrencePreset } from '../(app)/contas-fixas/recurrence-form-dialog';
import { DebtFormDialog } from '../(app)/dividas/debt-form-dialog';
import { GoalFormDialog } from '../(app)/metas/goal-form-dialog';

/** 0 a 3: os passos; 4: o resumo final */
type Step = 0 | 1 | 2 | 3 | 4;

type DialogState =
    | { kind: 'account' }
    | { kind: 'card' }
    | { kind: 'recurrence'; preset: RecurrencePreset }
    | { kind: 'debt' }
    | { kind: 'goal'; emergency?: boolean; target?: number }
    | null;

const STEP_LABEL = ['Contas', 'Salário', 'Contas fixas', 'Dívidas e metas'];
const dashedButtonClass =
    'h-12 rounded-xl border border-dashed border-field bg-surface px-4 text-sm font-medium hover:border-brand-strong';
const cardClass = 'rounded-2xl border border-line bg-surface';

const sum = (items: { expectedAmount: string }[]) => items.reduce((s, r) => s + Number(r.expectedAmount), 0);

/**
 * Onboarding de conta nova: contas e saldo, salário, contas fixas, dívidas e metas, e um resumo.
 * Cada passo pode ser pulado. Os botões abrem os formulários das telas normais.
 */
export function OnboardingView() {
    const router = useRouter();
    const [step, setStep] = useState<Step>(0);
    const [dialog, setDialog] = useState<DialogState>(null);
    const month = currentMonth();

    const me = useMe();
    const recurrences = useRecurrences(month);
    const complete = useCompleteOnboarding();

    const items = recurrences.data?.items.filter((r) => r.active) ?? [];
    const incomes = items.filter((r) => r.type === 'INCOME');
    const expenses = items.filter((r) => r.type === 'EXPENSE').sort((a, b) => a.dayOfMonth - b.dayOfMonth);

    // Concluir e pular dão no mesmo: não volta a aparecer
    const finish = () => complete.mutate(undefined, { onSuccess: () => router.replace('/inicio') });
    const next = () => setStep((s) => Math.min(s + 1, 4) as Step);
    const back = () => setStep((s) => Math.max(s - 1, 0) as Step);

    const firstName = me.data?.name.split(' ')[0];

    return (
        <div className="min-h-screen bg-ground">
            <div className="mx-auto flex min-h-screen max-w-[560px] flex-col px-4 sm:px-6">
                <header className="flex items-center justify-between pt-4">
                    {step === 0 ? (
                        <span className="font-display text-lg font-semibold">Capiconta</span>
                    ) : (
                        <button
                            type="button"
                            onClick={back}
                            className="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-brand hover:text-brand-strong"
                        >
                            <ChevronLeft className="size-4" aria-hidden />
                            Voltar
                        </button>
                    )}
                    {step < 4 && (
                        <button
                            type="button"
                            onClick={finish}
                            disabled={complete.isPending}
                            className="min-h-11 px-1 text-sm font-medium text-brand hover:text-brand-strong"
                        >
                            Pular tudo
                        </button>
                    )}
                </header>

                {step < 4 && (
                    <div className="mt-2 flex flex-col gap-1.5">
                        <div className="grid grid-cols-4 gap-1.5" aria-hidden>
                            {STEP_LABEL.map((label, index) => (
                                <div key={label} className={cn('h-1.5 rounded-full', index <= step ? 'bg-primary' : 'bg-line')} />
                            ))}
                        </div>
                        <p className="text-[13px] text-muted">
                            Passo {step + 1} de 4 · {STEP_LABEL[step]}
                        </p>
                    </div>
                )}

                <main className="flex flex-1 flex-col gap-4 py-5">
                    {step === 0 && (
                        <AccountsStep firstName={firstName} onAdd={setDialog} onNext={next} />
                    )}
                    {step === 1 && <SalaryStep incomes={incomes} onAdd={setDialog} onNext={next} />}
                    {step === 2 && <FixedBillsStep expenses={expenses} onAdd={setDialog} onNext={next} />}
                    {step === 3 && <DebtsGoalsStep expenses={expenses} onAdd={setDialog} onNext={next} />}
                    {step === 4 && (
                        <DoneStep
                            incomes={incomes}
                            expenses={expenses}
                            onFinish={finish}
                            finishing={complete.isPending}
                            error={complete.error ? getErrorMessage(complete.error, 'Não foi possível concluir') : null}
                        />
                    )}
                </main>
            </div>

            {dialog?.kind === 'account' && <AccountDialog account={null} onClose={() => setDialog(null)} />}
            {dialog?.kind === 'card' && <CardFormDialog card={null} onClose={() => setDialog(null)} />}
            {dialog?.kind === 'recurrence' && (
                <RecurrenceFormDialog
                    recurrence={null}
                    defaultStartMonth={month}
                    preset={dialog.preset}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog?.kind === 'debt' && (
                <DebtFormDialog debtId={null} onClose={() => setDialog(null)} onCreated={() => setDialog(null)} />
            )}
            {dialog?.kind === 'goal' && (
                <GoalFormDialog
                    goal={null}
                    preset={dialog.emergency ? 'emergency' : undefined}
                    initialTarget={dialog.target}
                    onClose={() => setDialog(null)}
                />
            )}
        </div>
    );
}

/** Título do passo, rodapé com Continuar/Pular e o conteúdo no meio. */
function StepFrame({
    title,
    lead,
    children,
    onNext,
    nextLabel = 'Continuar',
    skipLabel = 'Pular este passo',
    busy,
    error,
}: {
    title: string;
    lead: string;
    children: ReactNode;
    onNext: () => void;
    nextLabel?: string;
    skipLabel?: string;
    busy?: boolean;
    error?: string | null;
}) {
    return (
        <>
            <div>
                <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
                <p className="mt-1.5 text-[15px] text-muted">{lead}</p>
            </div>
            {children}
            <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-1.5 border-t border-line bg-ground px-4 pt-3.5 pb-6 sm:-mx-6 sm:px-6">
                {error && (
                    <p role="alert" className={errorAlertClass}>
                        {error}
                    </p>
                )}
                <button type="button" onClick={onNext} disabled={busy} className={primaryButtonClass}>
                    {busy ? 'Salvando…' : nextLabel}
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    className="min-h-11 text-sm font-medium text-brand hover:text-brand-strong"
                >
                    {skipLabel}
                </button>
            </div>
        </>
    );
}

function Done() {
    return <Check className="size-[18px] shrink-0 text-brand" aria-hidden />;
}

// ─── Passo 1: contas e saldo ────────────────────────────────────────────────

function AccountsStep({
    firstName,
    onAdd,
    onNext,
}: {
    firstName?: string;
    onAdd: (d: DialogState) => void;
    onNext: () => void;
}) {
    const accounts = useAccounts();
    const cards = useCards();
    const update = useUpdateAccount();
    const main = mainAccount(accounts.data ?? []);
    // null = a pessoa ainda não mexeu: mostra o saldo inicial que está salvo
    const [balance, setBalance] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const shown = balance ?? (main ? formatAmountInput(main.initialBalance) : '');

    const extras = (accounts.data ?? []).filter((a) => !a.archived && a.id !== main?.id);
    const cardOf = (id: string) => cards.data?.find((c) => c.id === id);

    function save() {
        if (!main || balance === null) return onNext();
        const value = balance.trim() ? parseBRL(balance) : 0;
        if (value === null) return setError('Confira o saldo: use só números, como 2.340,00.');
        setError(null);
        if (value === Number(main.initialBalance)) return onNext();
        update.mutate({ id: main.id, input: { initialBalance: value } }, { onSuccess: onNext });
    }

    return (
        <StepFrame
            title={firstName ? `Oi, ${firstName}! Vamos montar sua Capiconta` : 'Vamos montar sua Capiconta'}
            lead="Uns minutinhos agora e a previsão do mês já sai certa. Dá para pular qualquer passo e completar depois."
            onNext={save}
            busy={update.isPending}
            error={error ?? (update.error ? getErrorMessage(update.error, 'Não foi possível salvar o saldo') : null)}
        >
            {main && (
                <section className={cn(cardClass, 'flex flex-col gap-3 p-4')}>
                    <div>
                        <p className="text-base font-semibold">{main.name}</p>
                        <p className="text-[13px] text-muted">{ACCOUNT_TYPE_LABEL[main.type]} · já criada</p>
                    </div>
                    <label className="flex flex-col gap-1.5 text-sm font-medium">
                        Quanto tem nela hoje?
                        <span className="flex h-[52px] items-center gap-2 rounded-xl border-2 border-primary px-3.5 focus-within:border-brand">
                            <span className="text-muted">R$</span>
                            <input
                                inputMode="decimal"
                                value={shown}
                                onChange={(e) => setBalance(e.target.value)}
                                onBlur={() => {
                                    const value = balance === null ? null : parseBRL(balance);
                                    if (value !== null) setBalance(formatAmountInput(value));
                                }}
                                placeholder="0,00"
                                className="min-w-0 flex-1 bg-transparent font-display text-[22px] font-semibold text-ink outline-none"
                            />
                        </span>
                    </label>
                    <p className="text-[13px] text-muted">É o saldo de partida. Depois, cada lançamento ajusta sozinho.</p>
                </section>
            )}

            <section className="flex flex-col gap-2">
                <h2 className="text-[15px] font-semibold">Tem outras contas ou cartões?</h2>
                {extras.map((a) => {
                    const card = isCardAccount(a) ? cardOf(a.id) : undefined;
                    return (
                        <div key={a.id} className={cn(cardClass, 'flex items-center gap-2.5 px-3.5 py-3')}>
                            <div className="min-w-0 flex-1">
                                <p className="text-[15px] font-medium">{a.name}</p>
                                <p className="text-[13px] text-muted">
                                    {card
                                        ? `Cartão de crédito · fecha dia ${card.closingDay}, vence dia ${card.dueDay}`
                                        : `${ACCOUNT_TYPE_LABEL[a.type]} · saldo ${formatBRL(a.balance)}`}
                                </p>
                            </div>
                            <Done />
                        </div>
                    );
                })}
                <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => onAdd({ kind: 'account' })} className={dashedButtonClass}>
                        + Outra conta
                    </button>
                    <button type="button" onClick={() => onAdd({ kind: 'card' })} className={dashedButtonClass}>
                        + Cartão de crédito
                    </button>
                </div>
            </section>
        </StepFrame>
    );
}

// ─── Passo 2: salário ───────────────────────────────────────────────────────

function SalaryStep({
    incomes,
    onAdd,
    onNext,
}: {
    incomes: Recurrence[];
    onAdd: (d: DialogState) => void;
    onNext: () => void;
}) {
    const salary = (payslip: boolean): DialogState => ({
        kind: 'recurrence',
        preset: { type: 'INCOME', description: 'Salário', payslip, categoryName: 'Salário' },
    });

    return (
        <StepFrame
            title="Como você recebe o salário?"
            lead="A entrada principal do mês. Com ela, a previsão sabe quanto entra e quando."
            onNext={onNext}
            skipLabel={incomes.length ? 'Pular este passo' : 'Não tenho salário fixo'}
        >
            {incomes.length === 0 ? (
                <div className="flex flex-col gap-2.5">
                    <ChoiceButton
                        title="Com holerite"
                        text="CLT ou servidor: bruto, INSS, IRRF, vale, consignado. Entra só o líquido."
                        strong
                        onClick={() => onAdd(salary(true))}
                    />
                    <ChoiceButton
                        title="Valor simples"
                        text="Um valor por mês, já líquido. Pode marcar que varia, como comissão ou freela."
                        onClick={() => onAdd(salary(false))}
                    />
                    <p className="text-[13px] text-muted">
                        Tem mais de uma renda? Adicione as outras depois, em Contas fixas.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-2.5">
                    {incomes.map((r) => (
                        <div key={r.id} className={cn(cardClass, 'flex flex-col gap-2.5 p-4')}>
                            <div className="flex items-center gap-2">
                                <span className="text-base font-semibold">{r.description}</span>
                                {r.kind === 'PAYSLIP' && (
                                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
                                        Holerite
                                    </span>
                                )}
                                <span className="ml-auto">
                                    <Done />
                                </span>
                            </div>
                            <p className="text-sm text-muted">
                                Dia {r.dayOfMonth} · {r.account.name}
                            </p>
                            <div className="flex items-baseline justify-between gap-2 border-t border-divider pt-2.5">
                                <span className="text-[13px] text-muted">
                                    {r.kind === 'PAYSLIP' ? 'Líquido esperado' : r.variable ? 'Média' : 'Por mês'}
                                </span>
                                <span className="font-display text-[22px] font-semibold text-income">
                                    {formatBRL(r.expectedAmount)}
                                </span>
                            </div>
                        </div>
                    ))}
                    <button
                        type="button"
                        onClick={() =>
                            onAdd({ kind: 'recurrence', preset: { type: 'INCOME', categoryName: 'Renda extra' } })
                        }
                        className={dashedButtonClass}
                    >
                        + Outra renda
                    </button>
                </div>
            )}
        </StepFrame>
    );
}

function ChoiceButton({
    title,
    text,
    strong,
    onClick,
}: {
    title: string;
    text: string;
    strong?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                'flex flex-col gap-1 rounded-2xl bg-surface p-4 text-left hover:border-brand-strong',
                strong ? 'border-2 border-primary' : 'border border-field',
            )}
        >
            <span className="text-base font-semibold">{title}</span>
            <span className="text-sm text-muted">{text}</span>
        </button>
    );
}

// ─── Passo 3: contas fixas ──────────────────────────────────────────────────

function FixedBillsStep({
    expenses,
    onAdd,
    onNext,
}: {
    expenses: Recurrence[];
    onAdd: (d: DialogState) => void;
    onNext: () => void;
}) {
    const suggestions = pendingSuggestions(expenses.map((r) => r.description));
    const total = sum(expenses);

    return (
        <StepFrame
            title="O que você paga todo mês?"
            lead="Toque nas que você tem. Cada uma abre o formulário já com nome e categoria; é só pôr o valor e o dia."
            onNext={onNext}
        >
            <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                    <button
                        key={s.name}
                        type="button"
                        onClick={() =>
                            onAdd({
                                kind: 'recurrence',
                                preset: { type: 'EXPENSE', description: s.name, categoryName: s.categoryName, variable: s.variable },
                            })
                        }
                        className="h-11 rounded-full border border-field bg-surface px-3.5 text-sm font-medium hover:border-brand-strong"
                    >
                        + {s.name}
                    </button>
                ))}
                <button
                    type="button"
                    onClick={() => onAdd({ kind: 'recurrence', preset: { type: 'EXPENSE' } })}
                    className="h-11 rounded-full border border-dashed border-field px-3.5 text-sm font-medium text-brand hover:border-brand-strong"
                >
                    Outra…
                </button>
            </div>

            {expenses.length > 0 && (
                <section className={cn(cardClass, 'px-4 py-1')}>
                    <ul>
                        {expenses.map((r) => (
                            <li key={r.id} className="flex items-center gap-3 border-b border-divider py-3">
                                <span className="w-8 shrink-0 text-center">
                                    <span className="block font-display text-lg font-semibold">
                                        {String(r.dayOfMonth).padStart(2, '0')}
                                    </span>
                                    <span className="block text-[11px] text-muted">dia</span>
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[15px]">{r.description}</span>
                                    <span className="block text-[13px] text-muted">
                                        {r.category?.name ?? 'Sem categoria'}
                                        {r.variable ? ' · varia' : ''}
                                    </span>
                                </span>
                                <span className="text-[15px] font-medium whitespace-nowrap tabular-nums">
                                    {r.variable ? '≈ ' : ''}
                                    {formatBRL(r.expectedAmount)}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <div className="flex items-baseline justify-between py-3">
                        <span className="text-sm text-muted">
                            {expenses.length === 1 ? '1 conta fixa por mês' : `${expenses.length} contas fixas por mês`}
                        </span>
                        <span className="font-display text-xl font-semibold tabular-nums">{formatBRL(total)}</span>
                    </div>
                </section>
            )}
            <p className="text-[13px] text-muted">
                Energia, água e gás já vêm marcadas como “o valor varia”: a previsão usa a média dos últimos meses.
            </p>
        </StepFrame>
    );
}

// ─── Passo 4: dívidas e metas ───────────────────────────────────────────────

function DebtsGoalsStep({
    expenses,
    onAdd,
    onNext,
}: {
    expenses: Recurrence[];
    onAdd: (d: DialogState) => void;
    onNext: () => void;
}) {
    const debts = useDebts();
    const goals = useGoals();
    const activeDebts = debts.data?.items.filter((d) => d.status === 'ACTIVE') ?? [];
    const activeGoals = goals.data?.filter((g) => g.status === 'ACTIVE') ?? [];
    const reserve = activeGoals.find((g) => /reserva|emerg/i.test(g.name));
    const otherGoals = activeGoals.filter((g) => g !== reserve);
    const target = emergencyTarget(sum(expenses));

    return (
        <StepFrame
            title="Dívidas e metas"
            lead="Opcional. Ajuda a ver quando tudo fica quitado e quanto dá para guardar."
            onNext={onNext}
            nextLabel="Concluir"
        >
            <section className={cn(cardClass, 'flex flex-col gap-2.5 p-4')}>
                <h2 className="text-base font-semibold">Tem alguma dívida ou empréstimo?</h2>
                {activeDebts.map((d) => (
                    <div key={d.id} className="flex items-center gap-2.5 rounded-xl border border-line px-3.5 py-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-medium">{d.name}</p>
                            <p className="text-[13px] text-muted">
                                Saldo {formatBRL(d.currentBalance)} · parcela {formatBRL(d.installmentAmount)} dia {d.dueDay}
                            </p>
                        </div>
                        <Done />
                    </div>
                ))}
                <button type="button" onClick={() => onAdd({ kind: 'debt' })} className={dashedButtonClass}>
                    {activeDebts.length ? '+ Outra dívida' : '+ Adicionar dívida'}
                </button>
                <p className="text-[13px] text-muted">
                    Consignado? Cadastre aqui e ligue ao desconto do holerite em Contas fixas.
                </p>
            </section>

            <section className="flex flex-col gap-2.5 rounded-2xl bg-forest p-4 text-forest-ink">
                <h2 className="text-base font-semibold">Reserva de emergência</h2>
                {reserve ? (
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-between text-sm text-forest-muted">
                            <span>
                                {formatBRL(reserve.saved)} de {formatBRL(reserve.targetAmount)}
                            </span>
                            {reserve.monthlyNeeded && <span>{formatBRL(reserve.monthlyNeeded)} por mês</span>}
                        </div>
                        <div className="h-2 rounded-full bg-forest-3">
                            <div
                                className="h-2 rounded-full bg-lime"
                                style={{ width: `${Math.max(2, Math.min(100, reserve.percent))}%` }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2.5">
                        <p className="text-sm text-forest-muted">
                            {target > 0
                                ? 'Sugestão: guardar 3 meses das suas contas fixas.'
                                : 'Um colchão para imprevistos. Comece com o valor que fizer sentido para você.'}
                        </p>
                        {target > 0 && (
                            <p className="font-display text-[28px] font-semibold text-lime">{formatBRL(target)}</p>
                        )}
                        <button
                            type="button"
                            onClick={() => onAdd({ kind: 'goal', emergency: true, target: target || undefined })}
                            className="h-12 rounded-xl bg-lime font-semibold text-forest"
                        >
                            Criar a reserva
                        </button>
                    </div>
                )}
            </section>

            {otherGoals.length > 0 && (
                <p className="text-sm text-muted">
                    Outras metas: {otherGoals.map((g) => g.name).join(', ')}
                </p>
            )}
            <button
                type="button"
                onClick={() => onAdd({ kind: 'goal' })}
                className="min-h-11 self-start text-sm font-medium text-brand hover:text-brand-strong"
            >
                + Outra meta (viagem, carro, curso…)
            </button>
        </StepFrame>
    );
}

// ─── Resumo final ───────────────────────────────────────────────────────────

function DoneStep({
    incomes,
    expenses,
    onFinish,
    finishing,
    error,
}: {
    incomes: Recurrence[];
    expenses: Recurrence[];
    onFinish: () => void;
    finishing: boolean;
    error: string | null;
}) {
    const accounts = useAccounts();
    const debts = useDebts();
    const goals = useGoals();
    const reminders = usePushReminders();

    const money = (accounts.data ?? []).filter((a) => !a.archived && !isCardAccount(a));
    const cards = (accounts.data ?? []).filter((a) => !a.archived && isCardAccount(a));
    const activeDebts = debts.data?.items.filter((d) => d.status === 'ACTIVE') ?? [];
    const activeGoals = goals.data?.filter((g) => g.status === 'ACTIVE') ?? [];
    // Consignado sai do salário: não conta de novo como saída
    const installments = activeDebts.filter((d) => !d.payroll).reduce((s, d) => s + Number(d.installmentAmount), 0);
    const surplus = sum(incomes) - sum(expenses) - installments;

    const rows = [
        {
            title: 'Contas',
            done: true,
            text: [
                money.map((a) => `${a.name} (${formatBRL(a.balance)})`).join(', '),
                cards.length ? `${cards.length === 1 ? 'cartão' : 'cartões'} ${cards.map((c) => c.name).join(', ')}` : '',
            ]
                .filter(Boolean)
                .join(' e '),
        },
        {
            title: incomes.length ? incomes.map((r) => r.description).join(', ') : 'Salário',
            done: incomes.length > 0,
            text: incomes.length
                ? `${incomes.some((r) => r.kind === 'PAYSLIP') ? 'Líquido esperado' : 'Por mês'} ${formatBRL(sum(incomes))}`
                : 'Pulado · dá para cadastrar depois em Contas fixas',
        },
        {
            title: expenses.length === 1 ? '1 conta fixa' : `${expenses.length} contas fixas`,
            done: expenses.length > 0,
            text: expenses.length
                ? `${formatBRL(sum(expenses))} por mês`
                : 'Pulado · dá para cadastrar depois em Contas fixas',
        },
        {
            title: 'Dívidas',
            done: activeDebts.length > 0,
            text: activeDebts.length
                ? `${activeDebts.map((d) => d.name).join(', ')} · ${formatBRL(activeDebts.reduce((s, d) => s + Number(d.installmentAmount), 0))} por mês em parcelas`
                : 'Nenhuma cadastrada · se tiver, fica em Dívidas',
        },
        {
            title: 'Metas',
            done: activeGoals.length > 0,
            text: activeGoals.length ? activeGoals.map((g) => g.name).join(', ') : 'Pulado · dá para criar depois em Metas',
        },
    ];

    return (
        <>
            <div>
                <h1 className="font-display text-[30px] leading-tight font-semibold tracking-tight">Tudo pronto!</h1>
                <p className="mt-1.5 text-[15px] text-muted">Com o que você contou, a previsão já está de pé.</p>
            </div>

            {incomes.length > 0 && (
                <div className="rounded-2xl bg-forest p-4 text-forest-ink">
                    <p className="text-[13px] text-forest-muted">Sobra prevista por mês</p>
                    <p
                        className={cn(
                            'font-display text-[32px] font-semibold tabular-nums',
                            surplus >= 0 ? 'text-lime' : 'text-forest-negative',
                        )}
                    >
                        {formatBRL(surplus)}
                    </p>
                    <p className="text-[13px] text-forest-muted">
                        Entradas fixas menos contas fixas e parcelas de dívidas. Gastos do dia a dia e faturas do cartão
                        entram conforme você lança.
                    </p>
                </div>
            )}

            <ul className={cn(cardClass, 'px-4 py-1')}>
                {rows.map((row) => (
                    <li key={row.title} className="flex items-center gap-3 border-b border-divider py-3 last:border-b-0">
                        {row.done ? <Done /> : <span className="size-[18px] shrink-0 rounded-full border-2 border-field" aria-hidden />}
                        <span className="min-w-0 flex-1">
                            <span className="block text-[15px]">{row.title}</span>
                            <span className="block text-[13px] text-muted">{row.text}</span>
                        </span>
                    </li>
                ))}
            </ul>

            {(reminders.status === 'off' || reminders.status === 'on') && (
                <section className={cn(cardClass, 'flex flex-col gap-2 px-4 py-3.5')}>
                    <div>
                        <p className="text-[15px] font-semibold">Quer um aviso das contas?</p>
                        <p className="text-[13px] text-muted">Uma notificação às 8h com o que vence hoje ou amanhã.</p>
                    </div>
                    {reminders.status === 'on' ? (
                        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                            <Check className="size-4" aria-hidden />
                            Lembretes ativados neste aparelho
                        </p>
                    ) : (
                        <button
                            type="button"
                            onClick={reminders.enable}
                            disabled={reminders.busy}
                            className="h-11 self-start rounded-xl border border-field px-4 text-sm font-medium hover:border-brand-strong"
                        >
                            {reminders.busy ? 'Ativando…' : 'Ativar lembretes'}
                        </button>
                    )}
                    {reminders.error && (
                        <p role="alert" className="text-sm text-expense">
                            {reminders.error}
                        </p>
                    )}
                </section>
            )}

            <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-1.5 border-t border-line bg-ground px-4 pt-3.5 pb-6 sm:-mx-6 sm:px-6">
                {error && (
                    <p role="alert" className={errorAlertClass}>
                        {error}
                    </p>
                )}
                <button type="button" onClick={onFinish} disabled={finishing} className={primaryButtonClass}>
                    {finishing ? 'Abrindo…' : 'Ir para o Início'}
                </button>
            </div>
        </>
    );
}