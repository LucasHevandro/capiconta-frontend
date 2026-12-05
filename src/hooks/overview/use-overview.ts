'use client';

import { useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';

/** Prefixo 'transactions': pagar uma conta, fatura ou parcela já atualiza a Visão geral. */
export function useOverview() {
    const { overview } = useRepositories();
    return useQuery({
        queryKey: ['transactions', 'overview'],
        queryFn: () => overview.get(),
    });
}