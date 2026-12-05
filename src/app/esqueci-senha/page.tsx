import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotPasswordForm } from './forgot-password-form';

export const metadata: Metadata = { title: 'Esqueci minha senha | Capiconta' };

export default function EsqueciSenhaPage() {
    return (
        <AuthShell>
            <ForgotPasswordForm />
        </AuthShell>
    );
}