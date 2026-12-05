'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { ForecastParams } from '@/core/domain/forecast/forecast.types';

export function useForecast(params: ForecastParams) {
    const { forecast } = useRepositories();
    return useQuery({
        // Prefixo 'transactions' de propósito: qualquer lançamento novo invalida a previsão
        queryKey: ['transactions', 'forecast', params],
        queryFn: () => forecast.get(params),
        placeholderData: keepPreviousData,
    });
}