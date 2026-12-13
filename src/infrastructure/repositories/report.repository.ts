import { apiClient } from '../http/api-client';
import type { MonthlyReport, NetWorthPoint, YearReport } from '@/core/domain/report/report.types';

export interface IReportRepository {
    monthly(months: number): Promise<MonthlyReport>;
    netWorth(months: number): Promise<{ points: NetWorthPoint[] }>;
    year(year: number): Promise<YearReport>;
}

export class HttpReportRepository implements IReportRepository {
    async monthly(months: number) {
        const { data } = await apiClient.get<MonthlyReport>('/reports/monthly', { params: { months } });
        return data;
    }

    async netWorth(months: number) {
        const { data } = await apiClient.get<{ points: NetWorthPoint[] }>('/reports/net-worth', { params: { months } });
        return data;
    }

    async year(year: number) {
        const { data } = await apiClient.get<YearReport>('/reports/year', { params: { year } });
        return data;
    }
}