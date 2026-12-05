'use client';

import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type {
    DebtInput,
    DebtPaymentInput,
    DebtPaymentKind,
    InstallmentInput,
    RenegotiateInput,
} from '@/core/domain/debt/debt.types';

export const debtKeys = {
    all: ['debts'] as const,
    list: (includeClosed: boolean) => ['debts', 'list', { includeClosed }] as const,
    detail: (id: string) => ['debts', 'detail', id] as const,
    preview: (id: string, params: object) => ['debts', 'preview', id, params] as const,
};

export function useDebts(includeClosed = false) {
    const { debt } = useRepositories();
    return useQuery({
        queryKey: debtKeys.list(includeClosed),
        queryFn: () => debt.list(includeClosed),
        placeholderData: keepPreviousData,
    });
}

export function useDebt(id: string | null) {
    const { debt } = useRepositories();
    return useQuery({
        queryKey: debtKeys.detail(id ?? ''),
        queryFn: () => debt.get(id!),
        enabled: Boolean(id),
    });
}

export function usePaymentPreview(
    id: string,
    params: { kind: DebtPaymentKind; amount?: number; interest?: number },
    enabled = true,
) {
    const { debt } = useRepositories();
    return useQuery({
        queryKey: debtKeys.preview(id, params),
        queryFn: () => debt.preview(id, params),
        enabled,
        placeholderData: keepPreviousData,
        retry: false,
        staleTime: 0,
    });
}

/** Dívida muda saldo da dívida e, nos pagamentos, lançamentos e contas. */
function useInvalidateDebts() {
    const queryClient = useQueryClient();
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: debtKeys.all }),
            queryClient.invalidateQueries({ queryKey: ['transactions'] }),
            queryClient.invalidateQueries({ queryKey: ['accounts'] }),
        ]);
}

export function useCreateDebt() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({ mutationFn: (input: DebtInput) => debt.create(input), onSuccess: invalidate });
}

export function useUpdateDebt() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: Partial<DebtInput> }) => debt.update(id, input),
        onSuccess: invalidate,
    });
}

export function useDeleteDebt() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({ mutationFn: (id: string) => debt.remove(id), onSuccess: invalidate });
}

export function useReplaceInstallments() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({
        mutationFn: ({ id, installments }: { id: string; installments: InstallmentInput[] }) =>
            debt.replaceInstallments(id, installments),
        onSuccess: invalidate,
    });
}

export function usePayDebt() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: DebtPaymentInput }) => debt.pay(id, input),
        onSuccess: invalidate,
    });
}

export function useReverseDebtPayment() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({
        mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) => debt.reverse(id, paymentId),
        onSuccess: invalidate,
    });
}

export function useRenegotiateDebt() {
    const { debt } = useRepositories();
    const invalidate = useInvalidateDebts();
    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: RenegotiateInput }) => debt.renegotiate(id, input),
        onSuccess: invalidate,
    });
}