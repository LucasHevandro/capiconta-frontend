'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { HttpAuthRepository } from '@/infrastructure/repositories/auth.repository';
import type { IAuthRepository } from '@/core/domain/auth/auth.repository.interface';

interface Repositories {
    auth: IAuthRepository;
}

const repositories: Repositories = {
    auth: new HttpAuthRepository(),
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