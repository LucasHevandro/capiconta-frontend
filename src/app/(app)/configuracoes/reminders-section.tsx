'use client';

import { BellRing, Check } from 'lucide-react';
import { usePushReminders } from '@/hooks/use-push-reminders';
import { useMe, useUpdateProfile } from '@/hooks/auth/use-auth';
import { errorAlertClass, primaryButtonClass } from '@/lib/form-styles';
import { cn, getErrorMessage } from '@/lib/utils';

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

            <MonthlySummarySwitch />
        </section>
    );
}

/** Resumo do mês: vale para a conta inteira (e-mail e todos os aparelhos com lembretes). */
function MonthlySummarySwitch() {
    const me = useMe();
    const update = useUpdateProfile();
    if (!me.data) return null;
    const on = update.isPending ? !me.data.monthlySummary : me.data.monthlySummary;

    return (
        <div className="mt-2 flex flex-col gap-2 border-t border-divider pt-4">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h3 id="resumo-mensal" className="font-semibold">
                        Resumo do mês
                    </h3>
                    <p className="text-sm text-muted">
                        No dia 1º, como o mês anterior fechou: quanto entrou, quanto saiu e onde você mais gastou. Chega por
                        e-mail e, nos aparelhos com lembretes ativados, como notificação.
                    </p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-labelledby="resumo-mensal"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ monthlySummary: !me.data.monthlySummary })}
                    // Área de toque de 44px; o desenho do interruptor fica no meio
                    className="grid h-11 w-14 shrink-0 place-items-center disabled:opacity-60"
                >
                    <span
                        aria-hidden
                        className={cn('relative h-7 w-12 rounded-full transition-colors', on ? 'bg-brand' : 'bg-line-strong')}
                    >
                        <span
                            className={cn(
                                'absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform',
                                on && 'translate-x-5',
                            )}
                        />
                    </span>
                </button>
            </div>
            {update.error && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(update.error, 'Não foi possível salvar')}
                </p>
            )}
        </div>
    );
}