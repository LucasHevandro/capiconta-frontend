export type DebtKind =
    | 'CREDIT_CARD'
    | 'PERSONAL_LOAN'
    | 'PAYROLL_LOAN'
    | 'FINANCING'
    | 'OVERDRAFT'
    | 'OTHER';

export const DEBT_KIND_LABEL: Record<DebtKind, string> = {
    CREDIT_CARD: 'Cartão de crédito',
    PERSONAL_LOAN: 'Empréstimo pessoal',
    PAYROLL_LOAN: 'Consignado',
    FINANCING: 'Financiamento',
    OVERDRAFT: 'Cheque especial',
    OTHER: 'Outra',
};

export type DebtStatus = 'ACTIVE' | 'PAID_OFF' | 'RENEGOTIATED';

/**
 * ADJUSTMENT: ajuste de saldo pelo extrato, feito ao editar a dívida (sem dinheiro, sem lançamento).
 * PAYROLL: parcela descontada no holerite (consignado), sem lançamento próprio.
 */
export type DebtPaymentKind = 'REGULAR' | 'EXTRA' | 'DOWN_PAYMENT' | 'PAYOFF' | 'ADJUSTMENT' | 'PAYROLL';

export const PAYMENT_KIND_LABEL: Record<DebtPaymentKind, string> = {
    REGULAR: 'Parcela',
    EXTRA: 'Amortização extra',
    DOWN_PAYMENT: 'Entrada do acordo',
    PAYOFF: 'Quitação',
    ADJUSTMENT: 'Ajuste de saldo',
    PAYROLL: 'Desconto em folha',
};

interface Ref {
    id: string;
    name: string;
}

export interface Debt {
    id: string;
    name: string;
    kind: DebtKind;
    creditor: string | null;
    status: DebtStatus;
    currentBalance: string;
    originalAmount: string | null;
    /** % ao mês, ex.: "4.50" */
    monthlyRate: string;
    /** % ao ano equivalente, ex.: "69.6" */
    annualRate: string;
    installmentAmount: string;
    totalInstallments: number | null;
    remainingInstallments: number | null;
    paidInstallments: number | null;
    dueDay: number;
    startDate: string | null;
    firstDueDate: string | null;
    paidOffAt: string | null;
    notes: string | null;
    account: Ref | null;
    category: (Ref & { color: string | null }) | null;
    renegotiatedFrom: Ref | null;
    renegotiatedInto: Ref | null;
    /** 0 a 1, ou null sem valor de referência */
    progress: number | null;
    monthlyInterest: string;
    /** false = a parcela não cobre os juros do mês: a dívida cresce */
    coversInterest: boolean;
    nextDue: { date: string; amount: string; number: number | null } | null;
    hasSchedule: boolean;
    paymentsCount: number;
    lastPaymentAt: string | null;
    /** Descontada em folha: o salário (conta fixa com holerite) que paga a parcela */
    payroll: { id: string; description: string } | null;
}

export interface DebtPayment {
    id: string;
    kind: DebtPaymentKind;
    amount: string;
    interest: string;
    principal: string;
    balanceAfter: string;
    paidAt: string;
    /** null no ajuste de saldo */
    transactionId: string | null;
}

export interface DebtDetail extends Debt {
    installments: { id: string; number: number; dueDate: string; amount: string; paid: boolean }[];
    payments: DebtPayment[];
}

export interface DebtList {
    summary: {
        activeCount: number;
        totalBalance: string;
        monthlyInstallments: string;
        monthlyInterest: string;
    };
    items: Debt[];
}

export interface DebtInput {
    name: string;
    kind: DebtKind;
    creditor?: string | null;
    currentBalance: number;
    originalAmount?: number;
    /** % ao mês: 4.5 = 4,5% */
    monthlyRate: number;
    installmentAmount?: number;
    totalInstallments?: number | null;
    remainingInstallments?: number | null;
    dueDay: number;
    startDate?: string | null;
    firstDueDate?: string | null;
    notes?: string | null;
    accountId?: string | null;
    categoryId?: string | null;
}

export interface DebtPaymentInput {
    kind: DebtPaymentKind;
    amount?: number;
    interest?: number;
    date?: string;
    accountId?: string;
}

export interface PaymentPreview {
    kind: DebtPaymentKind;
    amount: string;
    interest: string;
    principal: string;
    balanceBefore: string;
    balanceAfter: string;
    installmentNumber: number | null;
    paysOff: boolean;
    coversInterest: boolean;
}

/** Parcela do cronograma a gravar (substitui as ainda não pagas) */
export interface InstallmentInput {
    number?: number;
    dueDate: string;
    amount: number;
}

export interface RenegotiateInput extends Omit<DebtInput, 'name' | 'kind'> {
    name?: string;
    kind?: DebtKind;
    downPayment?: { amount: number; date?: string; accountId?: string };
}