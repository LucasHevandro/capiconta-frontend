export type InvoiceStatus = 'OPEN' | 'CLOSED' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
    OPEN: 'Aberta',
    CLOSED: 'Fechada',
    PARTIAL: 'Paga em parte',
    PAID: 'Paga',
    OVERDUE: 'Vencida',
};

export interface InvoiceSummary {
    /** Mês do vencimento (AAAA-MM): identifica a fatura */
    month: string;
    closingDate: string;
    dueDate: string;
    status: InvoiceStatus;
    total: string;
    paid: string;
    /** Crédito das faturas anteriores (pagamento a mais, estorno) que abateu esta */
    previousCredit?: string;
    remaining: string;
    itemsCount: number;
}

export interface Card {
    id: string;
    name: string;
    color: string | null;
    archived: boolean;
    creditLimit: string;
    closingDay: number;
    dueDay: number;
    paymentAccount: { id: string; name: string } | null;
    /** Comprado (inclusive parcelas futuras) menos o que já foi pago */
    used: string;
    available: string;
    currentInvoice: InvoiceSummary;
    /** Faturas já fechadas com valor a pagar */
    pendingInvoices: InvoiceSummary[];
    createdAt: string;
}

export interface InvoiceItem {
    id: string;
    /** CHARGE = compra; CREDIT = estorno/crédito */
    kind: 'CHARGE' | 'CREDIT';
    description: string;
    amount: string;
    date: string;
    category: { id: string; name: string; color: string | null } | null;
    recurrenceId: string | null;
    installment: { groupId: string; number: number; total: number } | null;
}

export interface InvoicePayment {
    /** id do lançamento de transferência */
    id: string;
    amount: string;
    date: string;
    account: { id: string; name: string };
}

export interface InvoiceDetail extends InvoiceSummary {
    card: { id: string; name: string; color: string | null };
    items: InvoiceItem[];
    payments: InvoicePayment[];
}

export interface CardInput {
    name: string;
    creditLimit: number;
    closingDay: number;
    dueDay: number;
    paymentAccountId?: string | null;
    color?: string | null;
    archived?: boolean;
}

export interface PayInvoiceInput {
    amount?: number;
    date?: string;
    accountId?: string;
}