'use client';

import { useMemo, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, FileUp } from 'lucide-react';
import { isCardAccount } from '@/core/domain/account/account.types';
import { useAccounts } from '@/hooks/accounts/use-accounts';
import { useCategories } from '@/hooks/categories/use-categories';
import { useImportStatement, useTransactionSuggestions } from '@/hooks/transactions/use-transactions';
import { formatBRL, formatDayMonth } from '@/lib/format';
import { errorAlertClass, labelClass, linkClass, primaryButtonClass, successAlertClass } from '@/lib/form-styles';
import { fold } from '@/lib/quick-entry';
import { decodeStatement, guessCategory, parseStatement, type ParsedStatement } from '@/lib/statement-import';
import { cn, getErrorMessage } from '@/lib/utils';

const selectClass = 'h-11 w-full min-w-0 rounded-[10px] border border-field bg-surface px-2.5 text-base';
const MAX_ROWS = 500;

interface Row {
    date: string;
    description: string;
    type: 'INCOME' | 'EXPENSE';
    amount: number;
    categoryId: string;
    include: boolean;
}

/** Pagamento de fatura e transferência entre contas já aparecem do outro lado: começam desmarcados. */
const LOOKS_LIKE_TRANSFER = /\b(pagamento (de |da )?fatura|pagamento recebido|transferencia entre contas|aplicacao|resgate)\b/;

/**
 * Importar extrato: lê o OFX ou CSV no aparelho, sugere a categoria de cada linha, a pessoa
 * revisa e só então envia. O que já foi lançado nessa conta é pulado no servidor.
 */
export function ImportView() {
    const accounts = useAccounts();
    const categories = useCategories();
    const suggestions = useTransactionSuggestions();
    const importStatement = useImportStatement();

    const [accountId, setAccountId] = useState('');
    const [fileName, setFileName] = useState('');
    const [parsed, setParsed] = useState<ParsedStatement | null>(null);
    const [fileError, setFileError] = useState('');
    const [invert, setInvert] = useState(false);
    const [rows, setRows] = useState<Row[]>([]);

    const usable = (accounts.data ?? []).filter((a) => !a.archived);
    const account = usable.find((a) => a.id === accountId);
    const active = useMemo(() => (categories.data ?? []).filter((c) => !c.archived), [categories.data]);

    function build(statement: ParsedStatement, flip: boolean): Row[] {
        const cats = active.map((c) => ({ id: c.id, name: c.name, kind: c.kind }));
        const history = suggestions.data?.history ?? [];
        return statement.rows.slice(0, MAX_ROWS).map((r) => {
            const signed = flip ? -r.amount : r.amount;
            const type = signed > 0 ? 'INCOME' : 'EXPENSE';
            return {
                date: r.date,
                description: r.description,
                type,
                amount: Math.abs(signed),
                categoryId: guessCategory(r.description, type, cats, history) ?? '',
                include: !LOOKS_LIKE_TRANSFER.test(fold(r.description)),
            };
        });
    }

    async function handleFile(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setFileError('');
        importStatement.reset();
        if (file.size > 5 * 1024 * 1024) {
            setFileError('Arquivo grande demais (máximo 5 MB). Exporte um período menor.');
            return;
        }
        const statement = parseStatement(file.name, decodeStatement(await file.arrayBuffer()));
        if (!statement) {
            setParsed(null);
            setRows([]);
            setFileError(
                'Não encontramos lançamentos nesse arquivo. Use o OFX do banco ou um CSV com colunas de data, descrição e valor.',
            );
            return;
        }
        // Fatura de cartão costuma vir com as compras positivas: aí invertemos
        const positives = statement.rows.filter((r) => r.amount > 0).length;
        const flip = isCardAccount(account) && positives > statement.rows.length / 2;
        setFileName(file.name);
        setParsed(statement);
        setInvert(flip);
        setRows(build(statement, flip));
    }

    function toggleInvert() {
        if (!parsed) return;
        setInvert(!invert);
        setRows(build(parsed, !invert));
    }

    const update = (index: number, patch: Partial<Row>) =>
        setRows((current) => current.map((r, i) => (i === index ? { ...r, ...patch } : r)));

    const chosen = rows.filter((r) => r.include);
    const missing = chosen.filter((r) => !r.categoryId).length;
    const income = chosen.filter((r) => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0);
    const expense = chosen.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s + r.amount, 0);
    const result = importStatement.data;

    function fillMissing(kind: 'INCOME' | 'EXPENSE', categoryId: string) {
        if (!categoryId) return;
        setRows((current) => current.map((r) => (r.include && r.type === kind && !r.categoryId ? { ...r, categoryId } : r)));
    }

    function submit() {
        if (!accountId || chosen.length === 0 || missing > 0) return;
        importStatement.mutate(
            {
                accountId,
                rows: chosen.map((r) => ({
                    type: r.type,
                    amount: r.amount,
                    description: r.description.trim() || 'Sem descrição',
                    date: r.date,
                    categoryId: r.categoryId,
                })),
            },
            {
                onSuccess: () => {
                    setParsed(null);
                    setRows([]);
                },
            },
        );
    }

    const missingIncome = chosen.some((r) => r.type === 'INCOME' && !r.categoryId);
    const missingExpense = chosen.some((r) => r.type === 'EXPENSE' && !r.categoryId);

    return (
        <main className="mx-auto flex max-w-[1000px] flex-col gap-5 px-4 pt-5 pb-28 sm:px-8 sm:pt-7 lg:px-10">
            <header className="flex flex-col gap-1">
                <Link href="/lancamentos" className={cn(linkClass, 'inline-flex w-fit items-center gap-1 text-sm')}>
                    <ArrowLeft className="size-4" aria-hidden />
                    Lançamentos
                </Link>
                <h1 className="font-display text-[28px] font-semibold tracking-tight sm:text-[36px]">Importar extrato</h1>
                <p className="text-sm text-muted sm:text-[15px]">
                    Baixe o extrato no app ou site do banco (OFX ou CSV) e escolha aqui. O arquivo é lido no seu aparelho:
                    só os lançamentos que você confirmar são enviados.
                </p>
            </header>

            {result && (
                <div role="status" className={successAlertClass}>
                    {result.created === 1 ? '1 lançamento importado' : `${result.created} lançamentos importados`}
                    {result.skipped > 0 &&
                        ` · ${result.skipped} ${result.skipped === 1 ? 'já existia e foi pulado' : 'já existiam e foram pulados'}`}
                    {result.failed.length > 0 && ` · ${result.failed.length} não ${result.failed.length === 1 ? 'entrou' : 'entraram'}`}
                    .{' '}
                    <Link href="/lancamentos" className={linkClass}>
                        Ver lançamentos
                    </Link>
                    {result.failed.length > 0 && (
                        <ul className="mt-2 list-disc pl-5 text-danger-ink">
                            {result.failed.slice(0, 5).map((f) => (
                                <li key={f.index}>{f.message}</li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            <section className="grid gap-4 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 sm:p-5">
                <label className={labelClass}>
                    Conta ou cartão do extrato
                    <select
                        value={accountId}
                        onChange={(e) => {
                            setAccountId(e.target.value);
                            setParsed(null);
                            setRows([]);
                        }}
                        className={selectClass}
                    >
                        <option value="">Escolha…</option>
                        {usable.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.name}
                            </option>
                        ))}
                    </select>
                </label>
                <div className={labelClass}>
                    Arquivo
                    <label
                        className={cn(
                            'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed border-field px-3 font-medium',
                            accountId ? 'text-brand hover:bg-brand-soft' : 'pointer-events-none opacity-50',
                        )}
                    >
                        <FileUp className="size-5" aria-hidden />
                        {fileName && parsed ? fileName : 'Escolher OFX ou CSV'}
                        <input
                            type="file"
                            accept=".ofx,.qfx,.csv,.txt,text/csv"
                            className="sr-only"
                            disabled={!accountId}
                            onChange={handleFile}
                        />
                    </label>
                </div>
                {!accountId && <p className="text-sm text-muted sm:col-span-2">Escolha a conta primeiro: o extrato entra nela.</p>}
                {fileError && (
                    <p role="alert" className={cn(errorAlertClass, 'sm:col-span-2')}>
                        {fileError}
                    </p>
                )}
            </section>

            {parsed && rows.length > 0 && (
                <section aria-labelledby="revisar" className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h2 id="revisar" className="text-lg font-semibold">
                                Revise antes de importar
                            </h2>
                            <p className="text-sm text-muted">
                                {parsed.rows.length} linhas no {parsed.format}
                                {parsed.rows.length > MAX_ROWS && ` (mostrando as ${MAX_ROWS} primeiras; importe o resto depois)`}.
                                Pagamentos de fatura e transferências começam desmarcados: eles já aparecem na outra conta.
                            </p>
                        </div>
                        <button type="button" onClick={toggleInvert} className="h-11 rounded-xl border border-line-strong px-4 text-sm font-medium hover:bg-hover">
                            Inverter entradas e saídas
                        </button>
                    </div>

                    {(missingIncome || missingExpense) && (
                        <div className="flex flex-col gap-2 rounded-xl bg-warn-bg px-3.5 py-3 text-sm text-warn-ink sm:flex-row sm:items-center">
                            <span className="font-medium">
                                {missing === 1 ? '1 linha sem categoria.' : `${missing} linhas sem categoria.`}
                            </span>
                            {missingExpense && (
                                <CategoryFill label="Saídas sem categoria" kind="EXPENSE" categories={active} onPick={fillMissing} />
                            )}
                            {missingIncome && (
                                <CategoryFill label="Entradas sem categoria" kind="INCOME" categories={active} onPick={fillMissing} />
                            )}
                        </div>
                    )}

                    <ul className="flex flex-col divide-y divide-divider rounded-2xl border border-line bg-surface">
                        {rows.map((row, index) => (
                            <li
                                key={index}
                                className={cn(
                                    'grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-3 py-3 sm:grid-cols-[auto_70px_1fr_220px_120px] sm:px-4',
                                    !row.include && 'opacity-50',
                                )}
                            >
                                <input
                                    type="checkbox"
                                    checked={row.include}
                                    onChange={(e) => update(index, { include: e.target.checked })}
                                    aria-label={`Importar ${row.description}`}
                                    className="size-5 accent-[var(--color-brand)]"
                                />
                                <span className="hidden text-sm text-muted tabular-nums sm:block">{formatDayMonth(row.date)}</span>
                                <label className="min-w-0">
                                    <span className="sr-only">Descrição</span>
                                    <input
                                        value={row.description}
                                        maxLength={120}
                                        onChange={(e) => update(index, { description: e.target.value })}
                                        className="h-10 w-full min-w-0 rounded-lg border border-transparent bg-transparent px-2 hover:border-field focus:border-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                                    />
                                    <span className="px-2 text-xs text-muted sm:hidden">{formatDayMonth(row.date)}</span>
                                </label>
                                <span
                                    className={cn(
                                        'text-right font-semibold tabular-nums sm:order-last',
                                        row.type === 'INCOME' ? 'text-income' : 'text-expense',
                                    )}
                                >
                                    {row.type === 'INCOME' ? '+' : '−'}
                                    {formatBRL(row.amount)}
                                </span>
                                <label className="col-span-3 min-w-0 sm:col-span-1">
                                    <span className="sr-only">Categoria</span>
                                    <select
                                        value={row.categoryId}
                                        onChange={(e) => update(index, { categoryId: e.target.value })}
                                        aria-invalid={row.include && !row.categoryId}
                                        className={cn(selectClass, row.include && !row.categoryId && 'border-danger-ink')}
                                    >
                                        <option value="">{row.type === 'INCOME' ? 'Categoria de entrada…' : 'Categoria de saída…'}</option>
                                        {active
                                            .filter((c) => c.kind === row.type)
                                            .map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                    </select>
                                </label>
                            </li>
                        ))}
                    </ul>

                    {importStatement.error && (
                        <p role="alert" className={errorAlertClass}>
                            {getErrorMessage(importStatement.error, 'Não foi possível importar')}
                        </p>
                    )}

                    {/* Barra fixa: o botão fica à mão mesmo com centenas de linhas */}
                    <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3 shadow-lg lg:bottom-4">
                        <p className="text-sm">
                            <span className="font-semibold">{chosen.length} selecionados</span>
                            <span className="text-muted">
                                {' '}
                                · entradas {formatBRL(income)} · saídas {formatBRL(expense)}
                            </span>
                        </p>
                        <button
                            type="button"
                            onClick={submit}
                            disabled={chosen.length === 0 || missing > 0 || importStatement.isPending}
                            className={cn(primaryButtonClass, 'px-6')}
                        >
                            {importStatement.isPending
                                ? 'Importando…'
                                : missing > 0
                                    ? 'Falta categoria'
                                    : `Importar ${chosen.length}`}
                        </button>
                    </div>
                </section>
            )}
        </main>
    );
}

function CategoryFill({
    label,
    kind,
    categories,
    onPick,
}: {
    label: string;
    kind: 'INCOME' | 'EXPENSE';
    categories: { id: string; name: string; kind: string }[];
    onPick: (kind: 'INCOME' | 'EXPENSE', id: string) => void;
}) {
    return (
        <label className="min-w-0 sm:w-72">
            <span className="sr-only">{label}</span>
            <select value="" onChange={(e) => onPick(kind, e.target.value)} className={cn(selectClass, 'bg-surface')}>
                <option value="">{label}: usar…</option>
                {categories
                    .filter((c) => c.kind === kind)
                    .map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
            </select>
        </label>
    );
}