import type { BudgetSuggestions, BudgetSummary, SetBudgetInput } from './budget.types';

export interface IBudgetRepository {
    summary(month: string): Promise<BudgetSummary>;
    suggestions(month: string): Promise<BudgetSuggestions>;
    set(categoryId: string, input: SetBudgetInput): Promise<BudgetSummary>;
    removeOverride(categoryId: string, month: string): Promise<BudgetSummary>;
}