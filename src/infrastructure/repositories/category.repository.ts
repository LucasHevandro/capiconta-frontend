import { apiClient } from '../http/api-client';
import type { ICategoryRepository } from '@/core/domain/category/category.repository.interface';
import type {
    Category,
    CategoryInput,
    CategoryKind,
} from '@/core/domain/category/category.types';

export class HttpCategoryRepository implements ICategoryRepository {
    async list(params?: { kind?: CategoryKind; includeArchived?: boolean }) {
        const { data } = await apiClient.get<Category[]>('/categories', { params });
        return data;
    }

    async create(input: CategoryInput) {
        const { data } = await apiClient.post<Category>('/categories', input);
        return data;
    }

    async update(id: string, input: Partial<Omit<CategoryInput, 'kind'>>) {
        const { data } = await apiClient.patch<Category>(`/categories/${id}`, input);
        return data;
    }

    async remove(id: string) {
        await apiClient.delete(`/categories/${id}`);
    }
}