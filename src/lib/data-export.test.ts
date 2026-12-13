import { describe, expect, it } from 'vitest';
import { transactionsCsv, type DataExport, type ExportedTransaction } from './data-export';

const base: ExportedTransaction = {
    type: 'EXPENSE',
    amount: '1234.5',
    description: 'Mercado',
    date: '2026-12-05T00:00:00.000Z',
    paid: true,
    notes: null,
    accountId: 'a1',
    destinationAccountId: null,
    categoryId: 'c1',
    invoiceMonth: null,
    installmentNumber: null,
    installmentTotal: null,
};

const data = (transactions: ExportedTransaction[]): DataExport => ({
    exportedAt: '2026-12-13T12:00:00.000Z',
    accounts: [
        { id: 'a1', name: 'Nubank' },
        { id: 'a2', name: 'Cartão Inter' },
    ],
    categories: [{ id: 'c1', name: 'Mercado' }],
    transactions,
});

describe('transactionsCsv', () => {
    it('cabeçalho, BOM, data e valor no jeito brasileiro', () => {
        const csv = transactionsCsv(data([base]));
        expect(csv.startsWith('﻿Data;Descrição;Tipo;Valor;')).toBe(true);
        expect(csv.split('\r\n')[1]).toBe('05/12/2026;Mercado;Despesa;-1234,50;Nubank;;Mercado;Pago;;;');
    });

    it('receita positiva, transferência com destino, parcela e fatura', () => {
        const lines = transactionsCsv(
            data([
                { ...base, type: 'INCOME', amount: '5000', description: 'Salário', categoryId: null },
                { ...base, type: 'TRANSFER', amount: '800', description: 'Fatura', destinationAccountId: 'a2', categoryId: null },
                { ...base, description: 'Tênis', paid: false, installmentNumber: 2, installmentTotal: 3, invoiceMonth: '2027-01' },
            ]),
        ).split('\r\n');
        expect(lines[1]).toBe('05/12/2026;Salário;Receita;5000,00;Nubank;;;Pago;;;');
        expect(lines[2]).toBe('05/12/2026;Fatura;Transferência;800,00;Nubank;Cartão Inter;;Pago;;;');
        expect(lines[3]).toBe('05/12/2026;Tênis;Despesa;-1234,50;Nubank;;Mercado;Previsto;2/3;01/2027;');
    });

    it('protege ; aspas, quebra de linha e fórmulas', () => {
        const line = transactionsCsv(
            data([{ ...base, description: '=HYPERLINK("x")', notes: 'linha 1\nlinha; 2' }]),
        ).split('\r\n')[1];
        expect(line).toContain(`"'=HYPERLINK(""x"")"`);
        expect(transactionsCsv(data([{ ...base, notes: 'linha 1\nlinha; 2' }]))).toContain('"linha 1\nlinha; 2"');
    });
});