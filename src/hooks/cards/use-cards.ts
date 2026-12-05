'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import { useInvalidateFinance } from '@/hooks/transactions/use-transactions';
import type { CardInput, PayInvoiceInput } from '@/core/domain/card/card.types';

/**
 * Prefixo 'transactions' de propósito: compra lançada em Lançamentos,
 * conta fixa paga no cartão ou pagamento desfeito já atualizam os cartões.
 */
export const cardKeys = {
    all: ['transactions', 'cards'] as const,
    list: (includeArchived: boolean) => ['transactions', 'cards', 'list', { includeArchived }] as const,
    invoices: (cardId: string) => ['transactions', 'cards', cardId, 'invoices'] as const,
    invoice: (cardId: string, month: string) => ['transactions', 'cards', cardId, 'invoices', month] as const,
};

export function useCards(includeArchived = false) {
    const { card } = useRepositories();
    return useQuery({
        queryKey: cardKeys.list(includeArchived),
        queryFn: () => card.list(includeArchived),
    });
}

export function useCardInvoices(cardId: string | null) {
    const { card } = useRepositories();
    return useQuery({
        queryKey: cardKeys.invoices(cardId ?? ''),
        queryFn: () => card.invoices(cardId!),
        enabled: Boolean(cardId),
    });
}

export function useCardInvoice(cardId: string | null, month: string | null) {
    const { card } = useRepositories();
    return useQuery({
        queryKey: cardKeys.invoice(cardId ?? '', month ?? ''),
        queryFn: () => card.invoice(cardId!, month!),
        enabled: Boolean(cardId && month),
        placeholderData: keepPreviousData,
    });
}

export function useCreateCard() {
    const { card } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (input: CardInput) => card.create(input),
        onSuccess: invalidate,
    });
}

export function useUpdateCard() {
    const { card } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: Partial<CardInput> }) => card.update(id, input),
        onSuccess: invalidate,
    });
}

export function useDeleteCard() {
    const { card } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: (id: string) => card.remove(id),
        onSuccess: invalidate,
    });
}

export function usePayInvoice() {
    const { card } = useRepositories();
    const invalidate = useInvalidateFinance();
    return useMutation({
        mutationFn: ({ cardId, month, input }: { cardId: string; month: string; input: PayInvoiceInput }) =>
            card.payInvoice(cardId, month, input),
        onSuccess: invalidate,
    });
}