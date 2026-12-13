/**
 * Leitura de extrato bancário (OFX ou CSV) no navegador: o arquivo não sai do aparelho,
 * só as linhas que a pessoa revisar e confirmar.
 */
import { fold, KEYWORDS, type QuickCategory } from './quick-entry';

export interface StatementRow {
    /** AAAA-MM-DD */
    date: string;
    description: string;
    /** Com sinal, como no extrato: negativo = saiu dinheiro */
    amount: number;
}

export interface ParsedStatement {
    format: 'OFX' | 'CSV';
    rows: StatementRow[];
}

const pad = (n: number) => String(n).padStart(2, '0');
const cleanText = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 120);

/** Bytes do arquivo → texto. OFX de banco brasileiro costuma vir em Windows-1252. */
export function decodeStatement(bytes: ArrayBuffer): string {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, '');
    } catch {
        return new TextDecoder('windows-1252').decode(bytes);
    }
}

/** "1.234,56", "1234.56", "-R$ 12,90", "(12,90)" → número; null se não for valor. */
export function parseAmount(raw: string): number | null {
    let s = raw.trim().replace(/R\$|\s/g, '');
    if (!s) return null;
    let negative = false;
    if (/^\(.*\)$/.test(s)) {
        negative = true;
        s = s.slice(1, -1);
    }
    if (s.startsWith('-')) {
        negative = !negative;
        s = s.slice(1);
    } else if (s.startsWith('+')) s = s.slice(1);
    if (s.endsWith('-')) {
        negative = !negative;
        s = s.slice(0, -1);
    }
    if (!/^[\d.,]+$/.test(s)) return null;
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    // O separador decimal é o último que aparece; o outro é de milhar
    if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
    else if (lastDot > lastComma && lastComma >= 0) s = s.replace(/,/g, '');
    else if (lastDot >= 0 && s.split('.').length > 2) s = s.replace(/\./g, '');
    const value = Number(s);
    if (!Number.isFinite(value)) return null;
    return Math.round((negative ? -value : value) * 100) / 100;
}

/** "05/12/2026", "05/12/26", "2026-12-05", "20261205" → "2026-12-05"; null se não for data. */
export function parseDate(raw: string): string | null {
    const s = raw.trim();
    let y: number, m: number, d: number;
    let match = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    else if ((match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s))) {
        [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
        if (y < 100) y += 2000;
    } else if ((match = /^(\d{4})(\d{2})(\d{2})/.exec(s))) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    else return null;
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d || y < 1990 || y > 2100) return null;
    return `${y}-${pad(m)}-${pad(d)}`;
}

/** OFX (SGML ou XML): um lançamento por <STMTTRN>. */
export function parseOfx(text: string): StatementRow[] {
    const rows: StatementRow[] = [];
    const tag = (block: string, name: string) => {
        const m = new RegExp(`<${name}>([^<\\r\\n]*)`, 'i').exec(block);
        return m ? m[1].trim() : '';
    };
    for (const block of text.split(/<STMTTRN>/i).slice(1)) {
        const date = parseDate(tag(block, 'DTPOSTED'));
        const amount = parseAmount(tag(block, 'TRNAMT'));
        const description = cleanText(tag(block, 'MEMO') || tag(block, 'NAME') || tag(block, 'PAYEE'));
        if (date && amount !== null && amount !== 0) rows.push({ date, amount, description: description || 'Sem descrição' });
    }
    return rows;
}

/** Divide uma linha de CSV respeitando aspas ("Padaria; centro"). */
function splitCsvLine(line: string, sep: string): string[] {
    const out: string[] = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quoted) {
            if (c === '"' && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else if (c === '"') quoted = false;
            else cur += c;
        } else if (c === '"') quoted = true;
        else if (c === sep) {
            out.push(cur);
            cur = '';
        } else cur += c;
    }
    out.push(cur);
    return out.map((s) => s.trim());
}

const DATE_COLS = ['data', 'date', 'data lancamento', 'data do lancamento', 'data da transacao', 'data movimento'];
const DESC_COLS = ['descricao', 'historico', 'title', 'lancamento', 'estabelecimento', 'description', 'memo', 'detalhes'];
const AMOUNT_COLS = ['valor', 'amount', 'valor (r$)', 'valor r$', 'quantia'];
const DEBIT_COLS = ['debito', 'saida', 'saidas', 'debito (r$)'];
const CREDIT_COLS = ['credito', 'entrada', 'entradas', 'credito (r$)'];

/**
 * CSV com cabeçalho: acha as colunas de data, descrição e valor pelo nome (ou débito e crédito
 * separados). Aceita vírgula, ponto e vírgula ou tab. Linhas que não são lançamento (saldo,
 * totais) ficam de fora.
 */
export function parseCsv(text: string): StatementRow[] {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    for (let h = 0; h < Math.min(lines.length, 15); h++) {
        const sep = [';', '\t', ','].sort((a, b) => lines[h].split(b).length - lines[h].split(a).length)[0];
        const header = splitCsvLine(lines[h], sep).map((c) => fold(c).trim());
        const find = (names: string[]) => header.findIndex((c) => names.includes(c));
        const iDate = find(DATE_COLS);
        const iDesc = find(DESC_COLS);
        const iAmount = find(AMOUNT_COLS);
        const iDebit = find(DEBIT_COLS);
        const iCredit = find(CREDIT_COLS);
        if (iDate < 0 || (iAmount < 0 && iDebit < 0 && iCredit < 0)) continue;

        const rows: StatementRow[] = [];
        for (const line of lines.slice(h + 1)) {
            const cells = splitCsvLine(line, sep);
            const date = parseDate(cells[iDate] ?? '');
            if (!date) continue;
            let amount: number | null;
            if (iAmount >= 0) amount = parseAmount(cells[iAmount] ?? '');
            else {
                const debit = parseAmount(cells[iDebit] ?? '') ?? 0;
                const credit = parseAmount(cells[iCredit] ?? '') ?? 0;
                amount = Math.round((credit - Math.abs(debit)) * 100) / 100;
            }
            if (amount === null || amount === 0) continue;
            const description = cleanText(iDesc >= 0 ? cells[iDesc] ?? '' : '');
            if (/^saldo\b/.test(fold(description))) continue;
            rows.push({ date, amount, description: description || 'Sem descrição' });
        }
        return rows;
    }
    return [];
}

export function parseStatement(fileName: string, text: string): ParsedStatement | null {
    const isOfx = /\.(ofx|qfx)$/i.test(fileName) || /<OFX>/i.test(text);
    const rows = isOfx ? parseOfx(text) : parseCsv(text);
    if (rows.length === 0) return null;
    return { format: isOfx ? 'OFX' : 'CSV', rows: rows.sort((a, b) => a.date.localeCompare(b.date)) };
}

export interface CategoryHint {
    description: string;
    type: string;
    categoryId: string | null;
}

/**
 * Categoria sugerida para uma linha: a que a pessoa já usou para essa descrição; senão a de
 * uma palavra conhecida ("UBER *TRIP" → Transporte). Só sugere, quem confirma é a pessoa.
 */
export function guessCategory(
    description: string,
    kind: 'INCOME' | 'EXPENSE',
    categories: QuickCategory[],
    history: CategoryHint[],
): string | undefined {
    const key = fold(description).replace(/\s+/g, ' ').trim();
    const valid = (id: string | null | undefined) => (id && categories.some((c) => c.id === id && c.kind === kind) ? id : undefined);

    const same = history.find((h) => h.type === kind && fold(h.description).trim() === key);
    if (valid(same?.categoryId)) return same!.categoryId!;
    const prefix = history.find((h) => {
        const name = fold(h.description).trim();
        return h.type === kind && name.length >= 4 && key.startsWith(name);
    });
    if (valid(prefix?.categoryId)) return prefix!.categoryId!;

    const words = key.replace(/[^a-z0-9]+/g, ' ');
    for (const [regex, names] of KEYWORDS) {
        if (!regex.test(words)) continue;
        const found = names.map((n) => categories.find((c) => c.kind === kind && fold(c.name).trim() === n)).find(Boolean);
        if (found) return found.id;
    }
    return undefined;
}