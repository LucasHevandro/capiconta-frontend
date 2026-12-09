import { describe, expect, it } from 'vitest';
import { formatAmountInput, formatBRL, parseBRL, shiftMonth } from './format';

/** FT1 do code review: o que a pessoa digita vira o valor gravado. */
describe('parseBRL', () => {
    it.each([
        ['312,40', 312.4],
        ['1.234,56', 1234.56],
        ['R$ 50', 50],
        ['R$ 1.234,56', 1234.56],
        ['1234.56', 1234.56],
        ['1.5', 1.5],
        ['1.234', 1234], // ponto com 3 dígitos depois: milhar
        ['1.234.567', 1234567],
        ['0,07', 0.07],
        ['  99,9 ', 99.9],
    ])('"%s" → %p', (input, value) => {
        expect(parseBRL(input)).toBe(value);
    });

    it.each(['', 'R$', 'abc', '12,3,4'])('"%s" não é valor', (input) => {
        expect(parseBRL(input)).toBeNull();
    });
});

describe('formatBRL', () => {
    it('positivo no formato brasileiro', () => {
        expect(formatBRL('1234.5')).toBe('R$\u00a01.234,50');
    });

    it('negativo com o sinal de menos, que não fica sozinho no fim da linha', () => {
        expect(formatBRL(-11320)).toBe('\u2212R$\u00a011.320,00');
        expect(formatBRL('-0.5')).toBe('\u2212R$\u00a00,50');
    });
});

describe('formatAmountInput', () => {
    it('volta para o campo no formato brasileiro', () => {
        expect(formatAmountInput('1234.5')).toBe('1.234,50');
        expect(parseBRL(formatAmountInput(1234.5))).toBe(1234.5);
    });
});

describe('shiftMonth', () => {
    it.each([
        ['2026-12', 1, '2027-01'],
        ['2027-01', -1, '2026-12'],
        ['2026-05', 12, '2027-05'],
    ])('%s %+d → %s', (month, delta, result) => {
        expect(shiftMonth(month, delta)).toBe(result);
    });
});