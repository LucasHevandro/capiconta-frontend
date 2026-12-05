import type { Category, CategoryInput, CategoryKind } from './category.types';

export interface ICategoryRepository {
    list(params?: { kind?: CategoryKind; includeArchived?: boolean }): Promise<Category[]>;
    create(input: CategoryInput): Promise<Category>;
    update(id: string, input: Partial<Omit<CategoryInput, 'kind'>>): Promise<Category>;
    remove(id: string): Promise<void>;
}