import { describe, expect, it } from 'vitest';
import { goalFromSimulationHref, readSimulatedGoal } from './goal-from-simulation';

describe('meta a partir da simulação', () => {
    it('vai e volta pelo endereço, com o prazo no último dia do mês', () => {
        const href = goalFromSimulationHref(10000, '2027-02');
        expect(href).toBe('/metas?nova=1&valor=10000.00&prazo=2027-02');
        const params = new URL(href, 'https://x.test').searchParams;
        expect(readSimulatedGoal(params)).toEqual({ target: 10000, targetDate: '2027-02-28' });
    });

    it('ignora prazo inválido e valor estranho', () => {
        expect(readSimulatedGoal(new URLSearchParams('nova=1&valor=abc&prazo=2027-13'))).toEqual({
            target: 0,
            targetDate: null,
        });
        expect(readSimulatedGoal(new URLSearchParams('valor=500'))).toBeNull();
    });
});