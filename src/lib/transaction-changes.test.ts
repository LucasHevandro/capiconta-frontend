import { describe, expect, it } from 'vitest';
import { changedFields } from './transaction-changes';
import type { Transaction, TransactionInput } from '@/core/domain/transaction/transaction.types';

/** FD3 do code review: a edição manda só o que mudou, para não mover a compra de fatura. */

const original = {
    type: 'EXPENSE',
    amount: '100.00',
    description: 'Mercado',
    date: '2026-12-02',
    paid: true,
    notes: null,
    account: { id: 'cartao' },
    destinationAccount: null,
    category: { id: 'mercado' },
} as unknown as Transaction;

const form: TransactionInput = {
    type: 'EXPENSE',
    amount: 100,
    description: 'Mercado',
    date: '2026-12-02',
    paid: true,
    notes: null,
    accountId: 'cartao',
    destinationAccountId: null,
    categoryId: 'mercado',
};

describe('changedFields', () => {
    it('nada mudou: nada a enviar', () => {
        expect(changedFields(form, original)).toEqual({});
    });

    it('só a descrição', () => {
        expect(changedFields({ ...form, description: 'Mercado do mês' }, original)).toEqual({
            description: 'Mercado do mês',
        });
    });

    it('diferença menor que meio centavo não conta', () => {
        expect(changedFields({ ...form, amount: 100.001 }, original)).toEqual({});
    });

    it('data e conta', () => {
        expect(changedFields({ ...form, date: '2026-12-05', accountId: 'conta' }, original)).toEqual({
            date: '2026-12-05',
            accountId: 'conta',
        });
    });

    it('virou transferência', () => {
        expect(
            changedFields({ ...form, type: 'TRANSFER', destinationAccountId: 'poupanca', categoryId: null }, original),
        ).toEqual({ type: 'TRANSFER', destinationAccountId: 'poupanca', categoryId: null });
    });

    it('aplicar às parcelas manda os campos compartilhados mesmo iguais', () => {
        expect(changedFields(form, original, ['description', 'categoryId', 'notes'])).toEqual({
            description: 'Mercado',
            categoryId: 'mercado',
            notes: null,
        });
    });
});