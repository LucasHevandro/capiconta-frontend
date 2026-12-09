'use client';

import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type {
    PayRecurrenceInput,
    RecurrenceInput,
} from '@/core/domain/recurrence/recurrence.types';

export const recurrenceKeys = {
    all: ['recurrences'] as const,
    month: (month: string) => ['recurrences', month] as const,
};

export function useRecurrences(month: string) {
    const { recurrence } = useRepositories();
    return useQuery({
        queryKey: recurrenceKeys.month(month),
        queryFn: () => recurrence.listMonth(month),
        placeholderData: keepPreviousData,
    });
}

/**
 * Pagar/desmarcar cria ou apaga lançamento: mexe em saldos e listas.
 * No holerite com consignado, também registra ou desfaz a parcela da dívida.
 */
function useInvalidateRecurrences() {
    const queryClient = useQueryClient();
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: recurrenceKeys.all }),
            queryClient.invalidateQueries({ queryKey: ['transactions'] }),
            queryClient.invalidateQueries({ queryKey: ['accounts'] }),
            queryClient.invalidateQueries({ queryKey: ['debts'] }),
        ]);
}

export function useCreateRecurrence() {
    const { recurrence } = useRepositories();
    const invalidate = useInvalidateRecurrences();
    return useMutation({
        mutationFn: (input: RecurrenceInput) => recurrence.create(input),
        onSuccess: invalidate,
    });
}

export function useUpdateRecurrence() {
    const { recurrence } = useRepositories();
    const invalidate = useInvalidateRecurrences();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: Partial<RecurrenceInput> }) =>
            recurrence.update(id, input),
        onSuccess: invalidate,
    });
}

export function useDeleteRecurrence() {
    const { recurrence } = useRepositories();
    const invalidate = useInvalidateRecurrences();
    return useMutation({
        mutationFn: (id: string) => recurrence.remove(id),
        onSuccess: invalidate,
    });
}

export function usePayRecurrence() {
    const { recurrence } = useRepositories();
    const invalidate = useInvalidateRecurrences();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: PayRecurrenceInput }) =>
            recurrence.pay(id, input),
        onSuccess: invalidate,
    });
}

export function useUnpayRecurrence() {
    const { recurrence } = useRepositories();
    const invalidate = useInvalidateRecurrences();
    return useMutation({
        mutationFn: ({ id, month }: { id: string; month: string }) => recurrence.unpay(id, month),
        onSuccess: invalidate,
    });
}