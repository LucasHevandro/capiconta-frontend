'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { HttpAuthRepository } from '@/infrastructure/repositories/auth.repository';
import { HttpAccountRepository } from '@/infrastructure/repositories/account.repository';
import { HttpCategoryRepository } from '@/infrastructure/repositories/category.repository';
import { HttpTransactionRepository } from '@/infrastructure/repositories/transaction.repository';
import { HttpRecurrenceRepository } from '@/infrastructure/repositories/recurrence.repository';
import { HttpDebtRepository } from '@/infrastructure/repositories/debt.repository';
import { HttpCardRepository } from '@/infrastructure/repositories/card.repository';
import { HttpBudgetRepository } from '@/infrastructure/repositories/budget.repository';
import { HttpGoalRepository } from '@/infrastructure/repositories/goal.repository';
import { HttpInvestmentRepository } from '@/infrastructure/repositories/investment.repository';
import {
    HttpForecastRepository,
    type IForecastRepository,
} from '@/infrastructure/repositories/forecast.repository';
import {
    HttpPayoffPlanRepository,
    type IPayoffPlanRepository,
} from '@/infrastructure/repositories/payoff-plan.repository';
import { HttpPushRepository, type IPushRepository } from '@/infrastructure/repositories/push.repository';
import { HttpReportRepository, type IReportRepository } from '@/infrastructure/repositories/report.repository';
import { HttpApiKeyRepository, type IApiKeyRepository } from '@/infrastructure/repositories/api-key.repository';
import {
    HttpOverviewRepository,
    type IOverviewRepository,
} from '@/infrastructure/repositories/overview.repository';
import type { IAuthRepository } from '@/core/domain/auth/auth.repository.interface';
import type { IAccountRepository } from '@/core/domain/account/account.repository.interface';
import type { ICategoryRepository } from '@/core/domain/category/category.repository.interface';
import type { ITransactionRepository } from '@/core/domain/transaction/transaction.repository.interface';
import type { IRecurrenceRepository } from '@/core/domain/recurrence/recurrence.repository.interface';
import type { IDebtRepository } from '@/core/domain/debt/debt.repository.interface';
import type { ICardRepository } from '@/core/domain/card/card.repository.interface';
import type { IBudgetRepository } from '@/core/domain/budget/budget.repository.interface';
import type { IGoalRepository } from '@/core/domain/goal/goal.repository.interface';
import type { IInvestmentRepository } from '@/core/domain/investment/investment.repository.interface';

interface Repositories {
    auth: IAuthRepository;
    account: IAccountRepository;
    category: ICategoryRepository;
    transaction: ITransactionRepository;
    recurrence: IRecurrenceRepository;
    debt: IDebtRepository;
    forecast: IForecastRepository;
    payoffPlan: IPayoffPlanRepository;
    card: ICardRepository;
    budget: IBudgetRepository;
    goal: IGoalRepository;
    investment: IInvestmentRepository;
    overview: IOverviewRepository;
    push: IPushRepository;
    report: IReportRepository;
    apiKey: IApiKeyRepository;
}

const repositories: Repositories = {
    auth: new HttpAuthRepository(),
    account: new HttpAccountRepository(),
    category: new HttpCategoryRepository(),
    transaction: new HttpTransactionRepository(),
    recurrence: new HttpRecurrenceRepository(),
    debt: new HttpDebtRepository(),
    forecast: new HttpForecastRepository(),
    payoffPlan: new HttpPayoffPlanRepository(),
    card: new HttpCardRepository(),
    budget: new HttpBudgetRepository(),
    goal: new HttpGoalRepository(),
    investment: new HttpInvestmentRepository(),
    overview: new HttpOverviewRepository(),
    push: new HttpPushRepository(),
    report: new HttpReportRepository(),
    apiKey: new HttpApiKeyRepository(),
};

const RepositoriesContext = createContext<Repositories>(repositories);

export function RepositoriesProvider({ children }: { children: ReactNode }) {
    return (
        <RepositoriesContext.Provider value={repositories}>
            {children}
        </RepositoriesContext.Provider>
    );
}

export function useRepositories() {
    return useContext(RepositoriesContext);
}