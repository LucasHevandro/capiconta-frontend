import { apiClient } from '../http/api-client';
import type { Forecast, ForecastParams } from '@/core/domain/forecast/forecast.types';

export interface IForecastRepository {
    get(params: ForecastParams): Promise<Forecast>;
}

export class HttpForecastRepository implements IForecastRepository {
    async get(params: ForecastParams) {
        const { data } = await apiClient.get<Forecast>('/forecast', { params });
        return data;
    }
}