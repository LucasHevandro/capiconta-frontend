export type CategoryKind = 'INCOME' | 'EXPENSE';

export interface Category {
    id: string;
    name: string;
    kind: CategoryKind;
    color: string | null;
    icon: string | null;
    archived: boolean;
    createdAt: string;
    transactionCount: number;
}

export interface CategoryInput {
    name: string;
    kind: CategoryKind;
    color?: string;
    icon?: string;
    archived?: boolean;
}