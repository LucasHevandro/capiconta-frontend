'use client';

import { BellRing, Check } from 'lucide-react';
import { usePushReminders } from '@/hooks/use-push-reminders';
import { errorAlertClass, primaryButtonClass } from '@/lib/form-styles';
import { cn } from '@/lib/utils';

const secondaryButtonClass = 'h-11 rounded-xl border border-field px-4 font-medium hover:border-brand-strong disabled:opacity-50';

export function RemindersSection() {
    const { status, busy, error, notice, enable, disable, sendTest } = usePushReminders();

    return (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
            <div>
                <h2 className="font-display text-xl font-semibold">Lembretes</h2>
                <p className="text-sm text-muted">
                    Um aviso por dia, às 8h, com o que vence hoje ou amanhã: contas fixas, faturas, parcelas de dívidas e o
                    salário a receber. Vale para este aparelho; ative em cada um em que quiser receber.
                </p>
            </div>

            {status === 'checking' && <p className="text-sm text-muted">Verificando este aparelho…</p>}

            {status === 'unsupported' && (
                <p className="rounded-xl bg-tip-bg px-3.5 py-3 text-sm text-tip-ink">
                    Este navegador não recebe notificações. No celular, use o Chrome (Android) ou o app instalado na tela de
                    início (iPhone).
                </p>
            )}

            {status === 'ios-install' && (
                <p className="rounded-xl bg-tip-bg px-3.5 py-3 text-sm text-tip-ink">
                    No iPhone, os lembretes funcionam com o Capiconta na tela de início: no Safari, toque em Compartilhar →
                    Adicionar à Tela de Início, abra o app pelo ícone e volte aqui. Precisa do iOS 16.4 ou mais novo.
                </p>
            )}

            {status === 'denied' && (
                <p className="rounded-xl bg-tip-bg px-3.5 py-3 text-sm text-tip-ink">
                    As notificações estão bloqueadas para o Capiconta neste navegador. Libere nas permissões do site (o ícone
                    ao lado do endereço, ou nos ajustes do app) e recarregue a página.
                </p>
            )}

            {status === 'off' && (
                <button
                    type="button"
                    onClick={enable}
                    disabled={busy}
                    className={cn(primaryButtonClass, 'inline-flex items-center justify-center gap-2 self-start px-5')}
                >
                    <BellRing className="size-4" aria-hidden />
                    {busy ? 'Ativando…' : 'Ativar neste aparelho'}
                </button>
            )}

            {status === 'on' && (
                <div className="flex flex-col gap-3">
                    <p className="inline-flex items-center gap-2 self-start rounded-full bg-success-bg-strong px-3 py-1.5 text-sm font-semibold text-brand">
                        <Check className="size-4" aria-hidden />
                        Ativado neste aparelho
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={sendTest} disabled={busy} className={secondaryButtonClass}>
                            Enviar um teste
                        </button>
                        <button
                            type="button"
                            onClick={disable}
                            disabled={busy}
                            className="h-11 rounded-xl px-4 font-medium text-expense hover:bg-danger-bg disabled:opacity-50"
                        >
                            Desativar
                        </button>
                    </div>
                </div>
            )}

            {notice && (
                <p role="status" className="text-sm text-brand">
                    {notice}
                </p>
            )}
            {error && (
                <p role="alert" className={errorAlertClass}>
                    {error}
                </p>
            )}
        </section>
    );
}