import { apiClient } from '../http/api-client';
import type { IInvestmentRepository } from '@/core/domain/investment/investment.repository.interface';
import type {
    Coin,
    CreateInvestmentInput,
    IncomeInput,
    Investment,
    InvestmentKind,
    InvestmentLookup,
    InvestmentRates,
    OperationInput,
    PerformancePeriod,
    PortfolioPerformance,
    PortfolioSummary,
    PortfolioTargetsInput,
    UpdateInvestmentInput,
} from '@/core/domain/investment/investment.types';

export class HttpInvestmentRepository implements IInvestmentRepository {
    async list(includeArchived = false) {
        const { data } = await apiClient.get<Investment[]>('/investments', {
            params: includeArchived ? { includeArchived: true } : undefined,
        });
        return data;
    }

    async get(id: string) {
        const { data } = await apiClient.get<Investment>(`/investments/${id}`);
        return data;
    }

    async summary() {
        const { data } = await apiClient.get<PortfolioSummary>('/investments/summary');
        return data;
    }

    async performance(period: PerformancePeriod) {
        const { data } = await apiClient.get<PortfolioPerformance>('/investments/performance', { params: { period } });
        return data;
    }

    async lookup(kind: Exclude<InvestmentKind, 'FIXED_INCOME'>, code: string) {
        const { data } = await apiClient.get<InvestmentLookup>('/investments/lookup', { params: { kind, code } });
        return data;
    }

    async coins() {
        const { data } = await apiClient.get<Coin[]>('/investments/coins');
        return data;
    }

    async rates() {
        const { data } = await apiClient.get<InvestmentRates>('/investments/rates');
        return data;
    }

    async create(input: CreateInvestmentInput) {
        const { data } = await apiClient.post<Investment>('/investments', input);
        return data;
    }

    async update(id: string, input: UpdateInvestmentInput) {
        const { data } = await apiClient.patch<Investment>(`/investments/${id}`, input);
        return data;
    }

    async updateTargets(input: PortfolioTargetsInput) {
        const { data } = await apiClient.put<PortfolioTargetsInput>('/investments/targets', input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/investments/${id}`);
    }

    async addOperation(id: string, input: OperationInput) {
        const { data } = await apiClient.post<Investment>(`/investments/${id}/operations`, input);
        return data;
    }

    async removeOperation(id: string, operationId: string) {
        const { data } = await apiClient.delete<Investment>(`/investments/${id}/operations/${operationId}`);
        return data;
    }

    async addIncome(id: string, input: IncomeInput) {
        const { data } = await apiClient.post<Investment>(`/investments/${id}/incomes`, input);
        return data;
    }

    async removeIncome(id: string, incomeId: string) {
        const { data } = await apiClient.delete<Investment>(`/investments/${id}/incomes/${incomeId}`);
        return data;
    }
}