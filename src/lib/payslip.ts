import type { PayslipItemKind, PayslipItemMode } from '@/core/domain/recurrence/recurrence.types';
import { payslipTaxes } from './tax';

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
    /** Provento fora da base do INSS e do IRRF */
    taxFree?: boolean;
}

const cents = (value: number) => Math.round(value * 100 + (value >= 0 ? 1e-9 : -1e-9)) / 100;

/** INSS e IRRF calculados pela tabela sobre os proventos do mês. */
export const isTaxMode = (mode: PayslipItemMode) => mode === 'INSS' || mode === 'IRRF';

/** Contexto dos impostos: dependentes no IRRF e o mês da tabela (AAAA-MM; sem mês, o atual). */
export interface PayslipTaxContext {
    dependents?: number;
    month?: string;
}

/** Preenche INSS e IRRF a partir dos proventos já calculados. `inss`: valor que a pessoa digitou. */
function fillTaxes(
    items: { kind: PayslipItemKind; mode: PayslipItemMode; taxFree?: boolean }[],
    values: number[],
    tax: PayslipTaxContext,
    skip: (index: number) => boolean = () => false,
    inss: number | null = null,
) {
    if (!items.some((i) => isTaxMode(i.mode))) return values;
    // Base dos impostos: os proventos, menos os isentos (auxílio, reembolso)
    const gross = cents(items.reduce((s, i, index) => s + (i.kind === 'EARNING' && !i.taxFree ? values[index] : 0), 0));
    const taxes = payslipTaxes(gross, { ...tax, inss });
    return values.map((value, index) => {
        if (skip(index)) return value;
        if (items[index].mode === 'INSS') return taxes.inss;
        if (items[index].mode === 'IRRF') return taxes.irrf;
        return value;
    });
}

/** Soma dos proventos de valor fixo: a base dos percentuais. */
export function fixedEarnings(items: PayslipDraftItem[]) {
    return cents(items.filter((i) => i.kind === 'EARNING' && i.mode === 'FIXED').reduce((s, i) => s + (i.amount ?? 0), 0));
}

/** Valor de cada item no mês: fixo, % dos proventos fixos, a estimativa do variável, ou a tabela (INSS/IRRF). */
export function payslipValues(items: PayslipDraftItem[], tax: PayslipTaxContext = {}) {
    const base = fixedEarnings(items);
    const values = items.map((i) =>
        isTaxMode(i.mode) ? 0 : cents(i.mode === 'PERCENT' ? (base * (i.percent ?? 0)) / 100 : (i.amount ?? 0)),
    );
    return fillTaxes(items, values, tax);
}

/** Bruto, descontos e líquido a partir dos valores de cada item. */
export function payslipTotals(values: { kind: PayslipItemKind; amount: number }[]) {
    const gross = cents(values.filter((v) => v.kind === 'EARNING').reduce((s, v) => s + v.amount, 0));
    const deductions = cents(values.filter((v) => v.kind === 'DEDUCTION').reduce((s, v) => s + v.amount, 0));
    return { gross, deductions, net: cents(gross - deductions) };
}

/** Resumo do cadastro: proventos fixos, descontos fixos e %, impostos da tabela, variáveis (estimativa) e líquido. */
export function payslipSummary(items: PayslipDraftItem[], tax: PayslipTaxContext = {}) {
    const values = payslipValues(items, tax);
    let fixedDeductions = 0;
    let variableEarnings = 0;
    let variableDeductions = 0;
    let taxDeductions = 0;
    items.forEach((item, index) => {
        if (isTaxMode(item.mode)) {
            taxDeductions += values[index];
        } else if (item.mode === 'VARIABLE') {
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
        taxDeductions: cents(taxDeductions),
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
    taxFree?: boolean;
}

/**
 * Valores do recebimento, na ordem dos itens: o que a pessoa digitou. Um percentual que ela não
 * mexeu acompanha os proventos fixos digitados (aumentou o salário base, sobe o vale-transporte);
 * INSS e IRRF que ela não mexeu acompanham todos os proventos digitados, pela tabela.
 * INSS digitado entra na base do IRRF.
 */
export function receiveValues(
    items: PayslipReceiveItem[],
    typed: Record<string, number | null>,
    edited: ReadonlySet<string>,
    tax: PayslipTaxContext = {},
) {
    const follows = (i: PayslipReceiveItem) => (i.mode === 'PERCENT' || isTaxMode(i.mode)) && !edited.has(i.id);
    const base = fixedEarnings(
        items.map((i) => ({ kind: i.kind, mode: i.mode, amount: typed[i.id] ?? 0, percent: i.percent })),
    );
    const values = items.map((i) =>
        follows(i) && i.mode === 'PERCENT' ? cents((base * (i.percent ?? 0)) / 100) : cents(typed[i.id] ?? 0),
    );
    const inssItem = items.find((i) => i.mode === 'INSS' && edited.has(i.id));
    const inss = inssItem ? cents(typed[inssItem.id] ?? 0) : null;
    return fillTaxes(items, values, tax, (index) => !follows(items[index]), inss);
}