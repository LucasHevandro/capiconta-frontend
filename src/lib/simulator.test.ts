import { describe, expect, it } from 'vitest';
import { irRateFor, monthlyNeeded, monthsBetween, monthsToReach, netValue, simulateInvestment } from './simulator';

describe('IR regressivo', () => {
    it('por dias corridos', () => {
        expect(irRateFor(180)).toBe(0.225);
        expect(irRateFor(181)).toBe(0.2);
        expect(irRateFor(720)).toBe(0.175);
        expect(irRateFor(721)).toBe(0.15);
    });
});

describe('simulateInvestment', () => {
    // O exemplo do protótipo: R$ 5.000 + R$ 500/mês por 5 anos a 110% de um CDI de 14,90%
    const s = { initial: 5000, monthly: 500, annualRate: 14.9 * 1.1, exempt: false };

    it('bruto, IR e líquido em 5 anos', () => {
        const r = simulateInvestment(s, 60);
        expect(r.invested).toBe(35000);
        expect(r.gross).toBe(55299.77);
        expect(r.ir).toBe(3106.65);
        expect(r.net).toBe(52193.11);
        expect(r.gain).toBe(20299.77);
    });

    it('curva começa no valor inicial e termina no bruto', () => {
        const r = simulateInvestment(s, 60);
        expect(r.points).toHaveLength(61);
        expect(r.points[0]).toEqual({ month: 0, value: 5000, invested: 5000 });
        expect(r.points[60].value).toBe(r.gross);
    });

    it('isento não paga IR', () => {
        const r = simulateInvestment({ ...s, exempt: true }, 60);
        expect(r.ir).toBe(0);
        expect(r.net).toBe(r.gross);
    });

    it('sem rendimento é só o que guardou', () => {
        expect(simulateInvestment({ ...s, annualRate: 0 }, 12).net).toBe(11000);
    });
});

describe('meta', () => {
    // Reserva de emergência do protótipo: 30.000 até dez/2027, 12.400 guardados, 100% do CDI
    const s = { initial: 12400, annualRate: 14.9, exempt: false };

    it('quanto guardar por mês para chegar no prazo', () => {
        const needed = monthlyNeeded(s, 30000, 12);
        expect(needed).toBeCloseTo(1272.34, 1);
        expect(netValue({ ...s, monthly: needed }, 12)).toBeGreaterThanOrEqual(30000);
    });

    it('sem rendimento é dividir o que falta', () => {
        expect(monthlyNeeded({ ...s, annualRate: 0 }, 30000, 12)).toBeCloseTo(1466.67, 2);
    });

    it('o guardado chega sozinho: zero', () => {
        expect(monthlyNeeded({ initial: 30000, annualRate: 14.9, exempt: false }, 30000, 12)).toBe(0);
    });

    it('em quantos meses chega guardando um valor', () => {
        expect(monthsToReach({ ...s, monthly: 1500 }, 30000)).toBe(11);
        expect(monthsToReach({ ...s, monthly: 0, annualRate: 0 }, 30000)).toBeNull();
    });

    it('meses entre dois AAAA-MM', () => {
        expect(monthsBetween('2026-12', '2027-12')).toBe(12);
        expect(monthsBetween('2026-12', '2026-11')).toBe(-1);
    });
});