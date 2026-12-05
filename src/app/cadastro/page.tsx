import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Criar conta | Capiconta' };

export default function CadastroPage() {
    return (
        <AuthShell>
            <Suspense>
                <RegisterForm />
            </Suspense>
        </AuthShell>
    );
}