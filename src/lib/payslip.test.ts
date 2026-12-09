import { describe, expect, it } from 'vitest';
import { fixedEarnings, payslipSummary, payslipTotals, payslipValues, type PayslipDraftItem } from './payslip';

/** O exemplo do protótipo: bruto 6.000 e cinco descontos. Mesmos números do backend. */

const items: PayslipDraftItem[] = [
    { kind: 'EARNING', mode: 'FIXED', amount: 6000, percent: null },
    { kind: 'EARNING', mode: 'VARIABLE', amount: null, percent: null },
    { kind: 'DEDUCTION', mode: 'VARIABLE', amount: 641.51, percent: null },
    { kind: 'DEDUCTION', mode: 'VARIABLE', amount: 385.1, percent: null },
    { kind: 'DEDUCTION', mode: 'PERCENT', amount: null, percent: 6 },
    { kind: 'DEDUCTION', mode: 'FIXED', amount: 180, percent: null },
    { kind: 'DEDUCTION', mode: 'FIXED', amount: 380, percent: null },
];

describe('holerite na tela', () => {
    it('percentual sobre os proventos fixos', () => {
        expect(fixedEarnings(items)).toBe(6000);
        expect(payslipValues(items)[4]).toBe(360);
    });

    it('resumo do cadastro bate com o protótipo', () => {
        expect(payslipSummary(items)).toEqual({
            fixedEarnings: 6000,
            fixedDeductions: 920,
            variableEarnings: 0,
            variableDeductions: 1026.61,
            net: 4053.39,
        });
    });

    it('holerite recebido com hora extra', () => {
        expect(
            payslipTotals([
                { kind: 'EARNING', amount: 6000 },
                { kind: 'EARNING', amount: 312.5 },
                { kind: 'DEDUCTION', amount: 685.26 },
                { kind: 'DEDUCTION', amount: 466.8 },
                { kind: 'DEDUCTION', amount: 360 },
                { kind: 'DEDUCTION', amount: 180 },
                { kind: 'DEDUCTION', amount: 380 },
            ]),
        ).toEqual({ gross: 6312.5, deductions: 2072.06, net: 4240.44 });
    });

    it('percentual arredondado ao centavo', () => {
        const values = payslipValues([
            { kind: 'EARNING', mode: 'FIXED', amount: 1621.33, percent: null },
            { kind: 'DEDUCTION', mode: 'PERCENT', amount: null, percent: 6 },
        ]);
        expect(values[1]).toBe(97.28);
    });
});