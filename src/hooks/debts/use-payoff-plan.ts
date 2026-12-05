'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { PayoffPlanParams } from '@/core/domain/debt/payoff-plan.types';

export function usePayoffPlan(params: PayoffPlanParams) {
    const { payoffPlan } = useRepositories();
    return useQuery({
        // Prefixo 'debts': pagar, cadastrar ou renegociar uma dívida já invalida o plano
        queryKey: ['debts', 'payoff-plan', params],
        queryFn: () => payoffPlan.simulate(params),
        placeholderData: keepPreviousData,
    });
}