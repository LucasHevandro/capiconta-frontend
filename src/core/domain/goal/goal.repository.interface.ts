import type { ContributionInput, EmergencySuggestion, Goal, GoalInput } from './goal.types';

export interface IGoalRepository {
    list(includeArchived?: boolean): Promise<Goal[]>;
    get(id: string): Promise<Goal>;
    emergencySuggestion(): Promise<EmergencySuggestion>;
    create(input: GoalInput): Promise<Goal>;
    update(id: string, input: Partial<GoalInput>): Promise<Goal>;
    remove(id: string): Promise<void>;
    contribute(id: string, input: ContributionInput): Promise<Goal>;
    removeContribution(id: string, contributionId: string): Promise<Goal>;
}