'use client';

import { useLogout, useMe } from '@/hooks/auth/use-auth';
import { CapiLogo } from '@/components/brand/capi-logo';

export default function InicioPage() {
    const { data: user, isLoading } = useMe();
    const logout = useLogout();

    return (
        <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6 sm:p-10">
            <CapiLogo className="text-ink" />

            <section className="rounded-2xl border border-line bg-surface p-6">
                {isLoading ? (
                    <p className="text-muted">Carregando…</p>
                ) : (
                    <>
                        <p className="text-muted">Olá,</p>
                        <h1 className="font-display text-4xl font-semibold tracking-tight">
                            {user?.name}
                        </h1>
                        <p className="mt-1 text-muted">{user?.email}</p>
                        {user?.salaryDay && (
                            <p className="mt-1 text-muted">
                                Mês financeiro começa no dia {user.salaryDay}
                            </p>
                        )}
                    </>
                )}

                <button
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                    className="mt-6 h-11 rounded-xl border border-field px-5 font-medium hover:border-forest disabled:opacity-50"
                >
                    {logout.isPending ? 'Saindo…' : 'Sair'}
                </button>
            </section>

            <p className="text-sm text-muted">
                Página provisória: a visão geral do protótipo entra nas próximas fatias.
            </p>
        </main>
    );
}