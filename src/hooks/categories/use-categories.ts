'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { CategoryInput, CategoryKind } from '@/core/domain/category/category.types';

export const categoryKeys = {
    all: ['categories'] as const,
    list: (kind?: CategoryKind, includeArchived = false) =>
        ['categories', { kind, includeArchived }] as const,
};

export function useCategories(kind?: CategoryKind, includeArchived = false) {
    const { category } = useRepositories();
    return useQuery({
        queryKey: categoryKeys.list(kind, includeArchived),
        queryFn: () =>
            category.list({
                kind,
                includeArchived: includeArchived || undefined,
            }),
    });
}

/** Categoria muda nomes e cores exibidos nos lançamentos. */
function useInvalidateCategories() {
    const queryClient = useQueryClient();
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
            queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        ]);
}

export function useCreateCategory() {
    const { category } = useRepositories();
    const invalidate = useInvalidateCategories();
    return useMutation({
        mutationFn: (input: CategoryInput) => category.create(input),
        onSuccess: invalidate,
    });
}

export function useUpdateCategory() {
    const { category } = useRepositories();
    const invalidate = useInvalidateCategories();
    return useMutation({
        mutationFn: ({
            id,
            input,
        }: {
            id: string;
            input: Partial<Omit<CategoryInput, 'kind'>>;
        }) => category.update(id, input),
        onSuccess: invalidate,
    });
}

export function useDeleteCategory() {
    const { category } = useRepositories();
    const invalidate = useInvalidateCategories();
    return useMutation({
        mutationFn: (id: string) => category.remove(id),
        onSuccess: invalidate,
    });
}