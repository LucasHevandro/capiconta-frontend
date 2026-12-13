'use client';

import { useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';

// Prefixo 'transactions': qualquer lançamento novo ou pago já atualiza os relatórios

export function useMonthlyReport(months = 12) {
    const { report } = useRepositories();
    return useQuery({
        queryKey: ['transactions', 'reports', 'monthly', months],
        queryFn: () => report.monthly(months),
    });
}

export function useNetWorthReport(months = 12) {
    const { report } = useRepositories();
    return useQuery({
        queryKey: ['transactions', 'reports', 'net-worth', months],
        queryFn: () => report.netWorth(months),
    });
}

export function useYearReport(year: number) {
    const { report } = useRepositories();
    return useQuery({
        queryKey: ['transactions', 'reports', 'year', year],
        queryFn: () => report.year(year),
    });
}