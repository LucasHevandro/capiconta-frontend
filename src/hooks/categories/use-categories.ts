'use client';

import { useQuery } from '@tanstack/react-query';
import { useRepositories } from '@/providers/repositories.provider';
import type { CategoryKind } from '@/core/domain/category/category.types';

export const categoryKeys = {
    all: ['categories'] as const,
    list: (kind?: CategoryKind) => ['categories', { kind }] as const,
};

export function useCategories(kind?: CategoryKind) {
    const { category } = useRepositories();
    return useQuery({
        queryKey: categoryKeys.list(kind),
        queryFn: () => category.list(kind ? { kind } : undefined),
    });
}