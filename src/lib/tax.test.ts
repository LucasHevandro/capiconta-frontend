import { describe, expect, it } from 'vitest';
import { inssFor, irrfFor, payslipTaxes, taxTableFor } from './tax';

/** Os mesmos casos do backend (tax-tables.spec.ts): a tela e o servidor precisam dar o mesmo valor. */

const { table } = taxTableFor('2026-06');

describe('tabelas de 2026', () => {
    it('fora do período usa a mais próxima e avisa', () => {
        expect(taxTableFor('2026-12').exact).toBe(true);
        expect(taxTableFor('2027-02').exact).toBe(false);
    });

    it('INSS progressivo até o teto', () => {
        expect(inssFor(1621, table)).toBe(121.58);
        expect(inssFor(3000, table)).toBe(248.6);
        expect(inssFor(6000, table)).toBe(641.51);
        expect(inssFor(20000, table)).toBe(988.09);
    });

    it('IRRF com simplificado, dependentes e redutor', () => {
        expect(irrfFor(7607.2, 0, 0, table)).toBe(1016.27);
        expect(irrfFor(5000, 501.51, 0, table)).toBe(0);
        expect(irrfFor(6000, 641.51, 0, table)).toBe(385.1);
        expect(irrfFor(10000, 988.09, 0, table)).toBe(1569.55);
        expect(irrfFor(8000, 921.51, 2, table)).toBe(933.58);
    });

    it('INSS corrigido entra na base do IRRF', () => {
        expect(payslipTaxes(10000, { month: '2026-03', inss: 900 })).toEqual({
            inss: 900,
            irrf: 1593.77,
            exact: true,
            year: '2026',
        });
    });
});