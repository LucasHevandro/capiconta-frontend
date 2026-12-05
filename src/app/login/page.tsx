import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Entrar | Capiconta' };

export default function LoginPage() {
    return (
        <AuthShell>
            <Suspense>
                <LoginForm />
            </Suspense>
        </AuthShell>
    );
}