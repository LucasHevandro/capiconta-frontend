import type {
    Card,
    CardInput,
    InvoiceDetail,
    InvoiceSummary,
    PayInvoiceInput,
} from './card.types';

export interface ICardRepository {
    list(includeArchived?: boolean): Promise<Card[]>;
    create(input: CardInput): Promise<Card>;
    update(id: string, input: Partial<CardInput>): Promise<Card>;
    remove(id: string): Promise<void>;
    invoices(cardId: string): Promise<InvoiceSummary[]>;
    invoice(cardId: string, month: string): Promise<InvoiceDetail>;
    payInvoice(cardId: string, month: string, input: PayInvoiceInput): Promise<InvoiceDetail>;
}