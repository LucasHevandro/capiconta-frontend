'use client';

import type { ReactNode } from 'react';
import { TanStackQueryProvider } from './query-client.provider';
import { RepositoriesProvider } from './repositories.provider';
import { GoogleAuthProvider } from './google-oauth.provider';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <TanStackQueryProvider>
            <RepositoriesProvider>
                <GoogleAuthProvider>{children}</GoogleAuthProvider>
            </RepositoriesProvider>
        </TanStackQueryProvider>
    );
}