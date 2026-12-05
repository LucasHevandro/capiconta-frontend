import { apiClient } from '../http/api-client';
import type { ICardRepository } from '@/core/domain/card/card.repository.interface';
import type {
    Card,
    CardInput,
    InvoiceDetail,
    InvoiceSummary,
    PayInvoiceInput,
} from '@/core/domain/card/card.types';

export class HttpCardRepository implements ICardRepository {
    async list(includeArchived = false) {
        const { data } = await apiClient.get<Card[]>('/cards', {
            params: includeArchived ? { includeArchived: true } : undefined,
        });
        return data;
    }

    async create(input: CardInput) {
        const { data } = await apiClient.post<Card>('/cards', input);
        return data;
    }

    async update(id: string, input: Partial<CardInput>) {
        const { data } = await apiClient.patch<Card>(`/cards/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/cards/${id}`);
    }

    async invoices(cardId: string) {
        const { data } = await apiClient.get<InvoiceSummary[]>(`/cards/${cardId}/invoices`);
        return data;
    }

    async invoice(cardId: string, month: string) {
        const { data } = await apiClient.get<InvoiceDetail>(`/cards/${cardId}/invoices/${month}`);
        return data;
    }

    async payInvoice(cardId: string, month: string, input: PayInvoiceInput) {
        const { data } = await apiClient.post<InvoiceDetail>(
            `/cards/${cardId}/invoices/${month}/pay`,
            input,
        );
        return data;
    }
}