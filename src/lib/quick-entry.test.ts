import { describe, expect, it } from 'vitest';
import { parseQuickEntry, type QuickContext } from './quick-entry';

const ctx: QuickContext = {
    today: '2026-12-12', // sábado
    accounts: [
        { id: 'nu', name: 'Nubank', isCard: false },
        { id: 'nu-card', name: 'Cartão Nubank', isCard: true },
        { id: 'itau', name: 'Itaú', isCard: false },
        { id: 'poup', name: 'Poupança', isCard: false },
    ],
    categories: [
        { id: 'mercado', name: 'Mercado', kind: 'EXPENSE' },
        { id: 'transp', name: 'Transporte', kind: 'EXPENSE' },
        { id: 'lazer', name: 'Lazer', kind: 'EXPENSE' },
        { id: 'casa', name: 'Moradia', kind: 'EXPENSE' },
        { id: 'sal', name: 'Salário', kind: 'INCOME' },
        { id: 'extra', name: 'Renda extra', kind: 'INCOME' },
    ],
    history: [
        { type: 'EXPENSE', description: 'Café da Ana', categoryId: 'lazer', accountId: 'nu-card', destinationAccountId: null },
        { type: 'EXPENSE', description: 'Academia', categoryId: 'lazer', accountId: 'itau', destinationAccountId: null },
    ],
};

describe('parseQuickEntry', () => {
    it('saída simples: valor, conta, data e categoria pela palavra', () => {
        expect(parseQuickEntry('mercado 120 no nubank ontem', ctx)).toEqual({
            type: 'EXPENSE',
            amount: 120,
            description: 'Mercado',
            date: '2026-12-11',
            accountId: 'nu',
            categoryId: 'mercado',
        });
    });

    it('valor com centavos, cartão e parcelas', () => {
        expect(parseQuickEntry('comprei tênis 459,90 no cartão nubank em 3x', ctx)).toMatchObject({
            type: 'EXPENSE',
            amount: 459.9,
            description: 'Tênis',
            accountId: 'nu-card',
            installments: 3,
        });
    });

    it('ditado por voz: reais e centavos', () => {
        expect(parseQuickEntry('uber 23 reais e 50 centavos', ctx)).toMatchObject({
            amount: 23.5,
            description: 'Uber',
            categoryId: 'transp',
        });
    });

    it('milhar com ponto e entrada pela palavra', () => {
        expect(parseQuickEntry('recebi 5.000 de salário no itaú', ctx)).toMatchObject({
            type: 'INCOME',
            amount: 5000,
            description: 'Salário',
            accountId: 'itau',
            categoryId: 'sal',
        });
    });

    it('transferência de uma conta para outra', () => {
        expect(parseQuickEntry('transferi 500 do itaú para a poupança', ctx)).toMatchObject({
            type: 'TRANSFER',
            amount: 500,
            accountId: 'itau',
            destinationAccountId: 'poup',
            description: 'Transferência',
        });
    });

    it('pagar a fatura vira transferência para o cartão', () => {
        expect(parseQuickEntry('paguei a fatura do cartão nubank 1.468,27 pelo itaú', ctx)).toMatchObject({
            type: 'TRANSFER',
            amount: 1468.27,
            accountId: 'itau',
            destinationAccountId: 'nu-card',
        });
    });

    it('o que já foi lançado antes traz categoria e conta', () => {
        expect(parseQuickEntry('café da ana 12', ctx)).toMatchObject({
            description: 'Café da Ana',
            categoryId: 'lazer',
            accountId: 'nu-card',
            amount: 12,
        });
    });

    it('datas: dia, dia de mês, barra e dia da semana', () => {
        expect(parseQuickEntry('luz 180 dia 5', ctx)).toMatchObject({ date: '2026-12-05', categoryId: 'casa', amount: 180 });
        expect(parseQuickEntry('luz 180 dia 20', ctx).date).toBe('2026-11-20');
        expect(parseQuickEntry('luz 180 dia 3 de janeiro', ctx).date).toBe('2026-01-03');
        expect(parseQuickEntry('luz 180 05/11', ctx).date).toBe('2026-11-05');
        expect(parseQuickEntry('cinema 60 na quarta', ctx)).toMatchObject({ date: '2026-12-09', categoryId: 'lazer' });
        expect(parseQuickEntry('cinema 60 sábado', ctx).date).toBe('2026-12-12');
    });

    it('nome de categoria na frase', () => {
        expect(parseQuickEntry('bico de design 300 renda extra', ctx)).toMatchObject({ type: 'INCOME', categoryId: 'extra' });
    });

    it('o que não reconhece fica em branco', () => {
        expect(parseQuickEntry('presente', ctx)).toEqual({ type: 'EXPENSE', description: 'Presente' });
        expect(parseQuickEntry('   ', ctx)).toEqual({});
    });
});