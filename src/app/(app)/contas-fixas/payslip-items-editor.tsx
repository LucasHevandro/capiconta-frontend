'use client';

import { Plus, Trash2 } from 'lucide-react';
import { formatAmountInput, formatBRL, parseBRL } from '@/lib/format';
import { cn } from '@/lib/utils';
import { inputClass } from '@/lib/form-styles';
import { payslipSummary, type PayslipDraftItem } from '@/lib/payslip';
import type { Debt } from '@/core/domain/debt/debt.types';
import type {
    PayslipItemKind,
    PayslipItemMode,
    RecurrenceItem,
    RecurrenceItemInput,
} from '@/core/domain/recurrence/recurrence.types';

/** Item do holerite enquanto é editado: valores como texto, do jeito que a pessoa digita. */
export interface ItemDraft {
    key: string;
    id?: string;
    kind: PayslipItemKind;
    mode: PayslipItemMode;
    name: string;
    amount: string;
    percent: string;
    debtId: string;
}

const MODE_LABEL: Record<PayslipItemMode, string> = {
    FIXED: 'Valor fixo',
    PERCENT: '% dos proventos fixos',
    VARIABLE: 'Informo no mês',
};

let keySeq = 0;
const newKey = () => `novo-${++keySeq}`;

export function newDraft(kind: PayslipItemKind, over: Partial<ItemDraft> = {}): ItemDraft {
    return { key: newKey(), kind, mode: 'FIXED', name: '', amount: '', percent: '', debtId: '', ...over };
}

export function toDraft(item: RecurrenceItem): ItemDraft {
    return {
        key: item.id,
        id: item.id,
        kind: item.kind,
        mode: item.mode,
        name: item.name,
        amount: item.amount ? formatAmountInput(item.amount) : '',
        percent: item.percent !== null ? String(item.percent).replace('.', ',') : '',
        debtId: item.debt?.id ?? '',
    };
}

/** Composição inicial ao ligar o holerite: salário base (com o valor que já estava no campo), INSS e IRRF. */
export function defaultDrafts(baseAmount: string): ItemDraft[] {
    return [
        newDraft('EARNING', { name: 'Salário base', amount: baseAmount }),
        newDraft('DEDUCTION', { name: 'INSS', mode: 'VARIABLE' }),
        newDraft('DEDUCTION', { name: 'IRRF', mode: 'VARIABLE' }),
    ];
}

const parsePercent = (text: string) => parseBRL(text.replace('%', ''));

function toCalc(d: ItemDraft): PayslipDraftItem {
    return {
        kind: d.kind,
        mode: d.mode,
        amount: d.mode === 'PERCENT' ? null : parseBRL(d.amount),
        percent: d.mode === 'PERCENT' ? parsePercent(d.percent) : null,
    };
}

export function draftToInput(d: ItemDraft): RecurrenceItemInput {
    const calc = toCalc(d);
    return {
        ...(d.id && { id: d.id }),
        kind: d.kind,
        mode: d.mode,
        name: d.name.trim(),
        amount: calc.amount,
        percent: calc.percent,
        debtId: d.kind === 'DEDUCTION' && d.debtId ? d.debtId : null,
    };
}

/** Confere antes de enviar; as mesmas regras do servidor, com a mensagem do primeiro problema. */
export function draftsError(drafts: ItemDraft[]): string | null {
    if (!drafts.some((d) => d.kind === 'EARNING')) return 'Inclua pelo menos um provento (ex.: salário base).';
    for (const d of drafts) {
        const label = d.name.trim() || (d.kind === 'EARNING' ? 'provento sem nome' : 'desconto sem nome');
        if (!d.name.trim()) return `Dê um nome ao ${label}.`;
        const calc = toCalc(d);
        if (d.mode === 'FIXED' && (calc.amount === null || calc.amount < 0)) return `Informe o valor de "${label}".`;
        if (d.mode === 'PERCENT' && (calc.percent === null || calc.percent <= 0 || calc.percent > 100)) {
            return `"${label}": o percentual precisa estar entre 0% e 100%.`;
        }
    }
    const debtIds = drafts.filter((d) => d.kind === 'DEDUCTION' && d.debtId).map((d) => d.debtId);
    if (new Set(debtIds).size !== debtIds.length) return 'Cada dívida só pode ser paga por um desconto.';
    if (payslipSummary(drafts.map(toCalc)).net <= 0) {
        return 'Os descontos passam dos proventos: o líquido esperado precisa ser maior que zero.';
    }
    return null;
}

interface Props {
    drafts: ItemDraft[];
    onChange: (drafts: ItemDraft[]) => void;
    /** Dívidas ativas que podem ser pagas em folha */
    debts: Pick<Debt, 'id' | 'name' | 'installmentAmount'>[];
}

export function PayslipItemsEditor({ drafts, onChange, debts }: Props) {
    const summary = payslipSummary(drafts.map(toCalc));

    const update = (key: string, patch: Partial<ItemDraft>) =>
        onChange(drafts.map((d) => (d.key === key ? { ...d, ...patch } : d)));
    const remove = (key: string) => onChange(drafts.filter((d) => d.key !== key));
    const add = (kind: PayslipItemKind) => onChange([...drafts, newDraft(kind)]);

    return (
        <div className="flex flex-col gap-4">
            {(['EARNING', 'DEDUCTION'] as const).map((kind) => (
                <section key={kind} className="flex flex-col gap-2">
                    <h3 className="text-[15px] font-semibold">{kind === 'EARNING' ? 'Proventos' : 'Descontos'}</h3>
                    <ul className="flex flex-col gap-2">
                        {drafts
                            .filter((d) => d.kind === kind)
                            .map((d) => (
                                <ItemRow
                                    key={d.key}
                                    draft={d}
                                    debts={debts}
                                    usedDebtIds={drafts.filter((o) => o.key !== d.key && o.debtId).map((o) => o.debtId)}
                                    onChange={(patch) => update(d.key, patch)}
                                    onRemove={() => remove(d.key)}
                                />
                            ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() => add(kind)}
                        className="inline-flex min-h-10 items-center gap-1.5 self-start text-sm font-medium text-brand hover:text-brand-strong"
                    >
                        <Plus className="size-4" aria-hidden />
                        {kind === 'EARNING' ? 'Adicionar provento' : 'Adicionar desconto'}
                    </button>
                </section>
            ))}

            <div className="flex flex-col gap-1.5 rounded-2xl bg-forest p-4 text-sm text-forest-ink">
                <div className="flex justify-between gap-3">
                    <span>Proventos fixos</span>
                    <span className="tabular-nums">{formatBRL(summary.fixedEarnings)}</span>
                </div>
                <div className="flex justify-between gap-3">
                    <span>Descontos fixos e %</span>
                    <span className="tabular-nums">− {formatBRL(summary.fixedDeductions)}</span>
                </div>
                {(summary.variableEarnings > 0 || summary.variableDeductions > 0) && (
                    <div className="flex justify-between gap-3">
                        <span>Informados no mês (estimativa)</span>
                        <span className="tabular-nums">
                            {summary.variableEarnings > 0 && `+ ${formatBRL(summary.variableEarnings)} `}
                            {summary.variableDeductions > 0 && `− ${formatBRL(summary.variableDeductions)}`}
                        </span>
                    </div>
                )}
                <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-forest-3 pt-2">
                    <span className="text-forest-muted">Líquido esperado</span>
                    <span
                        className={cn(
                            'font-display text-2xl font-semibold tabular-nums',
                            summary.net > 0 ? 'text-lime' : 'text-forest-negative',
                        )}
                    >
                        {formatBRL(summary.net)}
                    </span>
                </div>
                <p className="text-xs text-forest-muted">
                    Os informados no mês usam a estimativa até o primeiro holerite; depois, a média dos últimos 3.
                </p>
            </div>
        </div>
    );
}

function ItemRow({
    draft,
    debts,
    usedDebtIds,
    onChange,
    onRemove,
}: {
    draft: ItemDraft;
    debts: Props['debts'];
    usedDebtIds: string[];
    onChange: (patch: Partial<ItemDraft>) => void;
    onRemove: () => void;
}) {
    const isDeduction = draft.kind === 'DEDUCTION';
    const modes: PayslipItemMode[] = isDeduction ? ['FIXED', 'PERCENT', 'VARIABLE'] : ['FIXED', 'VARIABLE'];
    const valueLabel =
        draft.mode === 'PERCENT' ? 'Percentual' : draft.mode === 'VARIABLE' ? 'Estimativa (opcional)' : 'Valor';
    const debtOptions = debts.filter((d) => d.id === draft.debtId || !usedDebtIds.includes(d.id));

    return (
        <li className="flex flex-col gap-2 rounded-xl border border-line p-3">
            <div className="flex items-center gap-2">
                <input
                    aria-label="Nome"
                    value={draft.name}
                    onChange={(e) => onChange({ name: e.target.value })}
                    placeholder={isDeduction ? 'Ex.: Plano de saúde' : 'Ex.: Salário base'}
                    maxLength={60}
                    className={cn(inputClass, 'h-11')}
                />
                <button
                    type="button"
                    onClick={onRemove}
                    aria-label={`Remover ${draft.name || 'item'}`}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-expense"
                >
                    <Trash2 className="size-4" aria-hidden />
                </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-[13px] text-muted">
                    Tipo
                    <select
                        value={draft.mode}
                        onChange={(e) => {
                            const mode = e.target.value as PayslipItemMode;
                            // Percentual não paga dívida (o valor da parcela não acompanha o salário)
                            onChange({ mode, ...(mode === 'PERCENT' && { debtId: '' }) });
                        }}
                        className={cn(inputClass, 'h-11 px-2 text-[15px] text-ink')}
                    >
                        {modes.map((m) => (
                            <option key={m} value={m}>
                                {MODE_LABEL[m]}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-[13px] text-muted">
                    {valueLabel}
                    {draft.mode === 'PERCENT' ? (
                        <span className="relative">
                            <input
                                inputMode="decimal"
                                value={draft.percent}
                                onChange={(e) => onChange({ percent: e.target.value })}
                                placeholder="Ex.: 6"
                                className={cn(inputClass, 'h-11 pr-8 text-ink')}
                            />
                            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted">%</span>
                        </span>
                    ) : (
                        <input
                            inputMode="decimal"
                            value={draft.amount}
                            onChange={(e) => onChange({ amount: e.target.value })}
                            onBlur={() => {
                                const value = parseBRL(draft.amount);
                                if (value !== null) onChange({ amount: formatAmountInput(value) });
                            }}
                            placeholder="0,00"
                            className={cn(inputClass, 'h-11 text-ink')}
                        />
                    )}
                </label>
            </div>

            {isDeduction && draft.mode !== 'PERCENT' && debtOptions.length > 0 && (
                <label className="flex flex-col gap-1 text-[13px] text-muted">
                    <span>
                        Paga a dívida <span className="text-muted">(opcional)</span>
                    </span>
                    <select
                        value={draft.debtId}
                        onChange={(e) => {
                            const debt = debts.find((d) => d.id === e.target.value);
                            // Ao ligar uma dívida sem valor preenchido, sugere a parcela dela
                            onChange({
                                debtId: e.target.value,
                                ...(debt && !draft.amount && { amount: formatAmountInput(debt.installmentAmount) }),
                            });
                        }}
                        className={cn(inputClass, 'h-11 px-2 text-[15px] text-ink')}
                    >
                        <option value="">Nenhuma</option>
                        {debtOptions.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.name} · parcela {formatBRL(d.installmentAmount)}
                            </option>
                        ))}
                    </select>
                    {draft.debtId && (
                        <span className="text-xs">Ao receber o salário, a parcela é registrada na dívida sem sair dinheiro da conta.</span>
                    )}
                </label>
            )}
        </li>
    );
}