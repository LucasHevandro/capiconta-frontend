'use client';

import { useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import type { ApiKey, ApiKeyScope, CreatedApiKey } from '@/core/domain/api-key/api-key.types';
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from '@/hooks/api-keys/use-api-keys';
import { API_URL } from '@/infrastructure/http/api-client';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import { cn, getErrorMessage } from '@/lib/utils';

const secondaryButtonClass =
    'inline-flex h-10 items-center gap-1.5 rounded-lg border border-field px-3 text-sm font-medium hover:border-brand-strong disabled:opacity-50';

const SCOPES: { id: ApiKeyScope; label: string; hint: string }[] = [
    { id: 'read', label: 'Ler', hint: 'consultar lançamentos, saldos, orçamento e relatórios' },
    { id: 'write', label: 'Lançar e alterar', hint: 'criar, editar e apagar lançamentos, contas e o resto' },
];

const ROUTES = 'lançamentos, contas, categorias, cartões, contas fixas, orçamento, visão geral, previsão e relatórios';

const dateTime = (iso: string) =>
    new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(
        new Date(iso),
    );

/** Chaves para agentes e integrações lançarem por você, sem a sua senha. */
export function ApiKeysSection() {
    const keys = useApiKeys();
    const create = useCreateApiKey();
    const [name, setName] = useState('');
    const [scopes, setScopes] = useState<ApiKeyScope[]>(['read', 'write']);
    const [created, setCreated] = useState<CreatedApiKey | null>(null);

    const active = (keys.data ?? []).filter((k) => !k.revokedAt);
    const revoked = (keys.data ?? []).filter((k) => k.revokedAt);

    function submit(event: FormEvent) {
        event.preventDefault();
        if (!name.trim() || scopes.length === 0) return;
        create.mutate(
            { name: name.trim(), scopes },
            {
                onSuccess: (key) => {
                    setCreated(key);
                    setName('');
                },
            },
        );
    }

    const toggle = (scope: ApiKeyScope) =>
        setScopes((current) => (current.includes(scope) ? current.filter((s) => s !== scope) : [...current, scope]));

    return (
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
            <div>
                <h2 className="font-display text-xl font-semibold">Chaves de API</h2>
                <p className="text-sm text-muted">
                    Para um agente ou integração lançar por você, sem a sua senha. A chave entra como a sua conta em {ROUTES}.
                    Ela não muda perfil, senha, e-mail nem exclui a conta, e não cria outras chaves.
                </p>
            </div>

            {created && <NewKey created={created} onDone={() => setCreated(null)} />}

            <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-line p-4">
                <label className={labelClass}>
                    Nome da chave
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={50}
                        placeholder="Ex.: Muse"
                        className={inputClass}
                    />
                </label>
                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1.5 text-sm font-medium">O que a chave pode fazer</legend>
                    {SCOPES.map((s) => (
                        <label key={s.id} className="flex min-h-11 items-center gap-3 text-sm">
                            <input
                                type="checkbox"
                                checked={scopes.includes(s.id)}
                                onChange={() => toggle(s.id)}
                                className="size-5 accent-[var(--color-brand)]"
                            />
                            <span>
                                <span className="font-medium">{s.label}</span>
                                <span className="text-muted">: {s.hint}</span>
                            </span>
                        </label>
                    ))}
                </fieldset>
                {create.error && (
                    <p role="alert" className={errorAlertClass}>
                        {getErrorMessage(create.error, 'Não foi possível criar a chave')}
                    </p>
                )}
                <button
                    type="submit"
                    disabled={!name.trim() || scopes.length === 0 || create.isPending}
                    className={cn(primaryButtonClass, 'inline-flex items-center justify-center gap-2 self-start px-5')}
                >
                    <KeyRound className="size-4" aria-hidden />
                    {create.isPending ? 'Criando…' : 'Criar chave'}
                </button>
            </form>

            {keys.isLoading ? (
                <p className="text-sm text-muted">Carregando…</p>
            ) : active.length === 0 ? (
                <p className="text-sm text-muted">Nenhuma chave ativa.</p>
            ) : (
                <ul className="flex flex-col divide-y divide-divider rounded-xl border border-line">
                    {active.map((key) => (
                        <KeyRow key={key.id} apiKey={key} />
                    ))}
                </ul>
            )}

            {revoked.length > 0 && (
                <details className="text-sm">
                    <summary className="cursor-pointer text-muted">Revogadas ({revoked.length})</summary>
                    <ul className="mt-2 flex flex-col gap-1 text-muted">
                        {revoked.map((key) => (
                            <li key={key.id}>
                                {key.name} · <code>{key.prefix}…</code> · revogada em {dateTime(key.revokedAt!)}
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            <details className="rounded-xl bg-tip-bg px-3.5 py-3 text-sm text-tip-ink">
                <summary className="cursor-pointer font-medium">Como usar</summary>
                <p className="mt-2">
                    Envie a chave no mesmo cabeçalho do login, para o endereço da API. Exemplo, um gasto de R$ 42,90 pago hoje:
                </p>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-surface p-3 text-xs text-ink">
                    {`POST ${API_URL}/transactions
Authorization: Bearer cpk_…
Content-Type: application/json

{ "type": "EXPENSE", "amount": 42.9, "description": "Mercado",
  "date": "AAAA-MM-DD", "accountId": "…", "categoryId": "…", "paid": true }`}
                </pre>
                <p className="mt-2">
                    Os ids de conta e categoria vêm de <code>GET /accounts</code> e <code>GET /categories</code>. Um
                    lançamento feito pela chave aparece no app como qualquer outro.
                </p>
            </details>
        </section>
    );
}

/** A chave inteira aparece uma vez só: depois o servidor guarda só o hash. */
function NewKey({ created, onDone }: { created: CreatedApiKey; onDone: () => void }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(created.key);
            setCopied(true);
        } catch {
            // Sem permissão de área de transferência: a pessoa seleciona e copia à mão
        }
    }

    return (
        <div role="status" className="flex flex-col gap-3 rounded-xl border-2 border-brand bg-brand-soft p-4">
            <p className="text-sm font-semibold">Chave &quot;{created.name}&quot; criada. Copie agora: ela não aparece de novo.</p>
            <code
                className="block overflow-x-auto rounded-lg bg-surface px-3 py-2.5 font-mono text-sm break-all select-all"
                aria-label="Chave de API"
            >
                {created.key}
            </code>
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copy} className={secondaryButtonClass}>
                    {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    {copied ? 'Copiada' : 'Copiar'}
                </button>
                <button type="button" onClick={onDone} className={secondaryButtonClass}>
                    Já guardei
                </button>
            </div>
            <p className="text-xs text-muted">
                Guarde no lugar onde o agente lê as credenciais. Não cole em conversas nem em arquivos que vão para o git.
            </p>
        </div>
    );
}

function KeyRow({ apiKey }: { apiKey: ApiKey }) {
    const revoke = useRevokeApiKey();
    const [confirming, setConfirming] = useState(false);

    return (
        <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <p className="font-medium">
                    {apiKey.name} <code className="text-sm font-normal text-muted">{apiKey.prefix}…</code>
                </p>
                <p className="text-sm text-muted">
                    {apiKey.scopes.map((s) => SCOPES.find((x) => x.id === s)?.label ?? s).join(' e ')} · criada em{' '}
                    {dateTime(apiKey.createdAt)} ·{' '}
                    {apiKey.lastUsedAt ? `último uso ${dateTime(apiKey.lastUsedAt)}` : 'ainda não usada'}
                </p>
                {revoke.error && (
                    <p role="alert" className={cn(errorAlertClass, 'mt-2')}>
                        {getErrorMessage(revoke.error, 'Não foi possível revogar')}
                    </p>
                )}
            </div>
            {confirming ? (
                <div className="flex shrink-0 gap-2">
                    <button
                        type="button"
                        disabled={revoke.isPending}
                        onClick={() => revoke.mutate(apiKey.id)}
                        className={cn(secondaryButtonClass, 'border-expense text-expense')}
                    >
                        {revoke.isPending ? 'Revogando…' : 'Revogar agora'}
                    </button>
                    <button type="button" onClick={() => setConfirming(false)} className={secondaryButtonClass}>
                        Cancelar
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setConfirming(true)}
                    aria-label={`Revogar a chave ${apiKey.name}`}
                    className={cn(secondaryButtonClass, 'shrink-0 self-start sm:self-auto')}
                >
                    Revogar
                </button>
            )}
        </li>
    );
}