import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { ConfirmEmailView } from './confirm-email-view';

export const metadata: Metadata = { title: 'Confirmar e-mail | Capiconta' };

export default function ConfirmarEmailPage() {
    return (
        <AuthShell>
            <Suspense>
                <ConfirmEmailView />
            </Suspense>
        </AuthShell>
    );
}