import { apiClient } from '../http/api-client';
import type { IDebtRepository } from '@/core/domain/debt/debt.repository.interface';
import type {
    DebtDetail,
    DebtInput,
    DebtList,
    DebtPaymentInput,
    DebtPaymentKind,
    InstallmentInput,
    PaymentPreview,
    RenegotiateInput,
} from '@/core/domain/debt/debt.types';

export class HttpDebtRepository implements IDebtRepository {
    async list(includeClosed = false) {
        const { data } = await apiClient.get<DebtList>('/debts', {
            params: includeClosed ? { includeClosed: true } : undefined,
        });
        return data;
    }

    async get(id: string) {
        const { data } = await apiClient.get<DebtDetail>(`/debts/${id}`);
        return data;
    }

    async create(input: DebtInput) {
        const { data } = await apiClient.post<DebtDetail>('/debts', input);
        return data;
    }

    async update(id: string, input: Partial<DebtInput>) {
        const { data } = await apiClient.patch<DebtDetail>(`/debts/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/debts/${id}`);
    }

    async replaceInstallments(id: string, installments: InstallmentInput[]) {
        const { data } = await apiClient.put<DebtDetail>(`/debts/${id}/installments`, { installments });
        return data;
    }

    async preview(id: string, params: { kind: DebtPaymentKind; amount?: number; interest?: number }) {
        const { data } = await apiClient.get<PaymentPreview>(`/debts/${id}/payments/preview`, { params });
        return data;
    }

    async pay(id: string, input: DebtPaymentInput) {
        const { data } = await apiClient.post<DebtDetail>(`/debts/${id}/payments`, input);
        return data;
    }

    async reverse(id: string, paymentId: string) {
        const { data } = await apiClient.delete<DebtDetail>(`/debts/${id}/payments/${paymentId}`);
        return data;
    }

    async renegotiate(id: string, input: RenegotiateInput) {
        const { data } = await apiClient.post<DebtDetail>(`/debts/${id}/renegotiate`, input);
        return data;
    }
}