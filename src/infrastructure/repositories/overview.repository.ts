import { apiClient } from '../http/api-client';
import type { Overview } from '@/core/domain/overview/overview.types';

export interface IOverviewRepository {
    get(): Promise<Overview>;
}

export class HttpOverviewRepository implements IOverviewRepository {
    async get() {
        const { data } = await apiClient.get<Overview>('/overview');
        return data;
    }
}