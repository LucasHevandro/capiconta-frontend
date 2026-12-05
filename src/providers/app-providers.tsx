'use client';

import type { ReactNode } from 'react';
import { TanStackQueryProvider } from './query-client.provider';
import { RepositoriesProvider } from './repositories.provider';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <TanStackQueryProvider>
            <RepositoriesProvider>{children}</RepositoriesProvider>
        </TanStackQueryProvider>
    );
}