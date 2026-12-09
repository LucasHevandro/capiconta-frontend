import type { PayslipItemKind, PayslipItemMode } from '@/core/domain/recurrence/recurrence.types';

/**
 * Contas do holerite na tela, enquanto a pessoa digita. As mesmas regras do backend
 * (src/recurrences/payslip.ts): o servidor recalcula ao salvar.
 */

export interface PayslipDraftItem {
    kind: PayslipItemKind;
    mode: PayslipItemMode;
    /** FIXED: o valor; VARIABLE: a estimativa (ou a média) */
    amount: number | null;
    /** PERCENT: em % (6 = 6%) */
    percent: number | null;
}

const cents = (value: number) => Math.round(value * 100 + (value >= 0 ? 1e-9 : -1e-9)) / 100;

/** Soma dos proventos de valor fixo: a base dos percentuais. */
export function fixedEarnings(items: PayslipDraftItem[]) {
    return cents(items.filter((i) => i.kind === 'EARNING' && i.mode === 'FIXED').reduce((s, i) => s + (i.amount ?? 0), 0));
}

/** Valor de cada item no mês: fixo, % dos proventos fixos, ou a estimativa do variável. */
export function payslipValues(items: PayslipDraftItem[]) {
    const base = fixedEarnings(items);
    return items.map((i) => cents(i.mode === 'PERCENT' ? (base * (i.percent ?? 0)) / 100 : (i.amount ?? 0)));
}

/** Bruto, descontos e líquido a partir dos valores de cada item. */
export function payslipTotals(values: { kind: PayslipItemKind; amount: number }[]) {
    const gross = cents(values.filter((v) => v.kind === 'EARNING').reduce((s, v) => s + v.amount, 0));
    const deductions = cents(values.filter((v) => v.kind === 'DEDUCTION').reduce((s, v) => s + v.amount, 0));
    return { gross, deductions, net: cents(gross - deductions) };
}

/** Resumo do cadastro: proventos fixos, descontos fixos e %, variáveis (estimativa) e líquido esperado. */
export function payslipSummary(items: PayslipDraftItem[]) {
    const values = payslipValues(items);
    let fixedDeductions = 0;
    let variableEarnings = 0;
    let variableDeductions = 0;
    items.forEach((item, index) => {
        if (item.mode === 'VARIABLE') {
            if (item.kind === 'EARNING') variableEarnings += values[index];
            else variableDeductions += values[index];
        } else if (item.kind === 'DEDUCTION') {
            fixedDeductions += values[index];
        }
    });
    const { net } = payslipTotals(items.map((item, index) => ({ kind: item.kind, amount: values[index] })));
    return {
        fixedEarnings: fixedEarnings(items),
        fixedDeductions: cents(fixedDeductions),
        variableEarnings: cents(variableEarnings),
        variableDeductions: cents(variableDeductions),
        net,
    };
}


/** Item do holerite no recebimento: o que importa para a conta. */
export interface PayslipReceiveItem {
    id: string;
    kind: PayslipItemKind;
    mode: PayslipItemMode;
    /** PERCENT: em % (6 = 6%) */
    percent: number | null;
}

/**
 * Valores do recebimento, na ordem dos itens: o que a pessoa digitou. Um percentual que ela não
 * mexeu acompanha os proventos fixos digitados (aumentou o salário base, sobe o vale-transporte).
 */
export function receiveValues(
    items: PayslipReceiveItem[],
    typed: Record<string, number | null>,
    edited: ReadonlySet<string>,
) {
    const auto = payslipValues(
        items.map((i) => ({
            kind: i.kind,
            mode: i.mode,
            amount: i.mode === 'PERCENT' ? null : (typed[i.id] ?? 0),
            percent: i.percent,
        })),
    );
    return items.map((i, index) => (i.mode === 'PERCENT' && !edited.has(i.id) ? auto[index] : cents(typed[i.id] ?? 0)));
}