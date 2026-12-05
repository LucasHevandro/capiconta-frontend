'use client';

import { GoogleLogin } from '@react-oauth/google';
import { GOOGLE_CLIENT_ID } from '@/providers/google-oauth.provider';
import { useGoogleLogin } from '@/hooks/auth/use-auth';
import { getErrorMessage } from '@/lib/utils';
import { errorAlertClass } from '@/lib/form-styles';

export function GoogleButton() {
    const google = useGoogleLogin();

    if (!GOOGLE_CLIENT_ID) return null;

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 text-[13px] text-muted">
                <span className="h-px flex-1 bg-line" />
                ou
                <span className="h-px flex-1 bg-line" />
            </div>

            <div className="flex justify-center">
                <GoogleLogin
                    onSuccess={({ credential }) => {
                        if (credential) google.mutate(credential);
                    }}
                    onError={() => google.reset()}
                    text="continue_with"
                    shape="rectangular"
                    size="large"
                    width={400}
                />
            </div>

            {google.isPending && (
                <p className="text-center text-sm text-muted">Entrando com Google…</p>
            )}
            {google.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(google.error, 'Não foi possível entrar com o Google')}
                </p>
            )}
        </div>
    );
}