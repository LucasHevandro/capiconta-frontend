export type RecurrenceType = 'INCOME' | 'EXPENSE';
export type OccurrenceStatus = 'PAID' | 'PENDING' | 'OVERDUE';

/** SIMPLE: conta fixa comum. PAYSLIP: salário com holerite (proventos e descontos; entra o líquido). */
export type RecurrenceKind = 'SIMPLE' | 'PAYSLIP';
export type PayslipItemKind = 'EARNING' | 'DEDUCTION';
/**
 * FIXED: mesmo valor todo mês. PERCENT: % dos proventos fixos. VARIABLE: informado no mês.
 * INSS e IRRF: calculados pela tabela sobre os proventos do mês.
 */
export type PayslipItemMode = 'FIXED' | 'PERCENT' | 'VARIABLE' | 'INSS' | 'IRRF';

/** Item da composição do salário, como a API devolve */
export interface RecurrenceItem {
    id: string;
    kind: PayslipItemKind;
    mode: PayslipItemMode;
    name: string;
    /** FIXED: o valor; VARIABLE: a estimativa até haver holerites */
    amount: string | null;
    /** PERCENT: em %, ex.: 6 */
    percent: number | null;
    /** Desconto que paga esta dívida (consignado) */
    debt: { id: string; name: string } | null;
    /** Provento fora da base do INSS e do IRRF (auxílio, reembolso) */
    taxFree: boolean;
    /** Valor sugerido neste mês (variáveis: média dos últimos 3 holerites) */
    suggested: string;
}

/** Holerite recebido: as linhas que vieram e os totais */
export interface Payslip {
    gross: string;
    deductions: string;
    net: string;
    lines: { id: string; kind: PayslipItemKind; name: string; amount: string; paysDebt: boolean }[];
}

export interface Recurrence {
    id: string;
    type: RecurrenceType;
    kind: RecurrenceKind;
    description: string;
    /** No holerite, o líquido esperado calculado ao salvar */
    amount: string;
    variable: boolean;
    /** Holerite: dependentes no IRRF calculado pela tabela */
    taxDependents: number;
    /** Valor previsto: o cadastrado, a média dos últimos 3 pagamentos se variável, ou o líquido esperado do holerite */
    expectedAmount: string;
    dayOfMonth: number;
    startDate: string;
    endDate: string | null;
    active: boolean;
    account: { id: string; name: string };
    category: { id: string; name: string; color: string | null } | null;
    /** Só no holerite; vazio na conta fixa comum */
    items: RecurrenceItem[];
    occurrence: {
        month: string;
        dueDate: string;
        applies: boolean;
        status: OccurrenceStatus | null;
        transaction: {
            id: string;
            amount: string;
            date: string;
            paid: boolean;
            payslip: Payslip | null;
        } | null;
    };
}

export interface RecurrenceMonth {
    month: string;
    summary: {
        income: { total: string; received: string; pending: string };
        expense: { total: string; paid: string; pending: string };
        pendingCount: number;
        overdueCount: number;
    };
    items: Recurrence[];
}

export interface RecurrenceItemInput {
    /** Item que já existe (ao editar); sem id, cria um novo */
    id?: string;
    kind: PayslipItemKind;
    mode: PayslipItemMode;
    name: string;
    amount?: number | null;
    /** Em %, ex.: 6 */
    percent?: number | null;
    debtId?: string | null;
    taxFree?: boolean;
}

export interface RecurrenceInput {
    type: RecurrenceType;
    kind?: RecurrenceKind;
    description: string;
    /** Obrigatório na conta comum; no holerite o servidor calcula pelos itens */
    amount?: number;
    variable?: boolean;
    dayOfMonth: number;
    startDate?: string;
    endDate?: string | null;
    accountId: string;
    categoryId: string;
    active?: boolean;
    /** Holerite: a lista inteira, na ordem de exibição */
    items?: RecurrenceItemInput[];
    /** Holerite: dependentes no IRRF calculado pela tabela */
    taxDependents?: number;
}

export interface PayRecurrenceInput {
    month: string;
    amount?: number;
    date?: string;
    accountId?: string;
    /** Holerite: o valor de cada item no mês (item que faltar usa o sugerido) */
    lines?: { itemId: string; amount: number }[];
}