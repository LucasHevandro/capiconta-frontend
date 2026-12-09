import { describe, expect, it } from 'vitest';
import { closingDateFor, dueDateForInvoice, invoiceMonthFor, splitInstallments } from './card-invoice';

/**
 * FT1 do code review. Estas regras são cópia das do backend (src/cards/invoice.ts): os
 * casos abaixo são os mesmos do invoice.spec.ts de lá. Se um mudar, o outro tem que mudar.
 */
describe('cartão que fecha e vence no mesmo mês (fecha 3, vence 10)', () => {
    const cycle = { closingDay: 3, dueDay: 10 };

    it.each([
        ['2026-12-02', '2026-12'], // antes do fechamento: fatura que vence este mês
        ['2026-12-03', '2027-01'], // no dia do fechamento: já é a próxima
        ['2026-12-20', '2027-01'],
    ])('compra em %s cai na fatura %s', (date, month) => {
        expect(invoiceMonthFor(date, cycle)).toBe(month);
    });

    it('fecha e vence no mês da fatura', () => {
        expect(closingDateFor('2027-01', cycle)).toBe('2027-01-03');
        expect(dueDateForInvoice('2027-01', cycle)).toBe('2027-01-10');
    });
});

describe('cartão que fecha num mês e vence no seguinte (fecha 25, vence 5)', () => {
    const cycle = { closingDay: 25, dueDay: 5 };

    it.each([
        ['2026-12-24', '2027-01'],
        ['2026-12-25', '2027-02'],
    ])('compra em %s cai na fatura %s', (date, month) => {
        expect(invoiceMonthFor(date, cycle)).toBe(month);
    });

    it('a fatura de janeiro fecha em dezembro', () => {
        expect(closingDateFor('2027-01', cycle)).toBe('2026-12-25');
    });
});

describe('fechamento no dia 31 (vence dia 10 do mês seguinte)', () => {
    const cycle = { closingDay: 31, dueDay: 10 };

    it('em fevereiro fecha no último dia do mês', () => {
        expect(closingDateFor('2027-03', cycle)).toBe('2027-02-28');
        expect(closingDateFor('2028-03', cycle)).toBe('2028-02-29');
    });

    it('compra em 28/02 já é da fatura seguinte', () => {
        expect(invoiceMonthFor('2027-02-27', cycle)).toBe('2027-03');
        expect(invoiceMonthFor('2027-02-28', cycle)).toBe('2027-04');
    });
});

describe('splitInstallments', () => {
    it.each([
        [100, 3, { first: 33.34, other: 33.33 }], // o centavo que sobra vai na primeira
        [90, 3, { first: 30, other: 30 }],
        [0.1, 3, { first: 0.04, other: 0.03 }],
    ])('%p em %px', (total, count, split) => {
        expect(splitInstallments(total, count)).toEqual(split);
    });

    it('a soma das parcelas bate com o total', () => {
        const { first, other } = splitInstallments(1234.57, 7);
        expect(Math.round((first + other * 6) * 100)).toBe(123457);
    });
});