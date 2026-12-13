/** Arquivo de "Baixar meus dados", na parte que a planilha de lançamentos usa. */
export interface DataExport {
    exportedAt: string;
    accounts: { id: string; name: string }[];
    categories: { id: string; name: string }[];
    transactions: ExportedTransaction[];
    [key: string]: unknown;
}

export interface ExportedTransaction {
    type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
    amount: string;
    description: string;
    date: string;
    paid: boolean;
    notes: string | null;
    accountId: string;
    destinationAccountId: string | null;
    categoryId: string | null;
    invoiceMonth: string | null;
    installmentNumber: number | null;
    installmentTotal: number | null;
}

const TYPE_LABEL: Record<ExportedTransaction['type'], string> = {
    INCOME: 'Receita',
    EXPENSE: 'Despesa',
    TRANSFER: 'Transferência',
};

const HEADER = [
    'Data',
    'Descrição',
    'Tipo',
    'Valor',
    'Conta',
    'Conta de destino',
    'Categoria',
    'Situação',
    'Parcela',
    'Fatura',
    'Observações',
];

/**
 * Campo de CSV: entre aspas quando tem ; aspas ou quebra de linha. Texto que começa com
 * = + - @ ganha um apóstrofo, para o Excel não rodar como fórmula (injeção em planilha).
 */
function cell(value: string, isText = true): string {
    let v = value;
    if (isText && /^[=+\-@\t\r]/.test(v)) v = `'${v}`;
    return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** 2026-12-05T00:00:00.000Z → 05/12/2026 (a data do lançamento não tem fuso) */
function brDate(iso: string): string {
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
}

/** 2026-12 → 12/2026 */
function brMonth(month: string | null): string {
    return month ? `${month.slice(5, 7)}/${month.slice(0, 4)}` : '';
}

/** Receita positiva, despesa negativa, transferência sem sinal; vírgula decimal, sem milhar. */
function brAmount(t: ExportedTransaction): string {
    const value = Number(t.amount) * (t.type === 'EXPENSE' ? -1 : 1);
    return value.toFixed(2).replace('.', ',');
}

/**
 * Planilha de lançamentos para abrir no Excel ou no Google Planilhas: separador ;,
 * vírgula decimal e BOM no começo para os acentos aparecerem certos no Excel.
 */
export function transactionsCsv(data: DataExport): string {
    const accounts = new Map(data.accounts.map((a) => [a.id, a.name]));
    const categories = new Map(data.categories.map((c) => [c.id, c.name]));

    const rows = data.transactions.map((t) =>
        [
            cell(brDate(t.date), false),
            cell(t.description),
            cell(TYPE_LABEL[t.type], false),
            cell(brAmount(t), false),
            cell(accounts.get(t.accountId) ?? ''),
            cell(t.destinationAccountId ? (accounts.get(t.destinationAccountId) ?? '') : ''),
            cell(t.categoryId ? (categories.get(t.categoryId) ?? '') : ''),
            cell(t.paid ? 'Pago' : 'Previsto', false),
            cell(t.installmentNumber && t.installmentTotal ? `${t.installmentNumber}/${t.installmentTotal}` : '', false),
            cell(brMonth(t.invoiceMonth), false),
            cell(t.notes ?? ''),
        ].join(';'),
    );

    return '﻿' + [HEADER.join(';'), ...rows].join('\r\n') + '\r\n';
}

/** Faz o navegador baixar o conteúdo como arquivo. */
export function downloadFile(content: string, fileName: string, mime: string) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Dá tempo do download começar antes de soltar a memória
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}