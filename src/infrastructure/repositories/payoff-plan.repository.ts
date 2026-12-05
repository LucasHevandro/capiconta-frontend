import { apiClient } from '../http/api-client';
import type { PayoffPlan, PayoffPlanParams } from '@/core/domain/debt/payoff-plan.types';

export interface IPayoffPlanRepository {
    simulate(params: PayoffPlanParams): Promise<PayoffPlan>;
}

export class HttpPayoffPlanRepository implements IPayoffPlanRepository {
    async simulate(params: PayoffPlanParams) {
        const { data } = await apiClient.post<PayoffPlan>('/debts/payoff-plan', params);
        return data;
    }
}