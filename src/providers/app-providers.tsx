'use client';

import type { ReactNode } from 'react';
import { TanStackQueryProvider } from './query-client.provider';
import { RepositoriesProvider } from './repositories.provider';
import { GoogleAuthProvider } from './google-oauth.provider';
import { SessionSync } from './session-sync';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <TanStackQueryProvider>
            <SessionSync />
            <RepositoriesProvider>
                <GoogleAuthProvider>{children}</GoogleAuthProvider>
            </RepositoriesProvider>
        </TanStackQueryProvider>
    );
}