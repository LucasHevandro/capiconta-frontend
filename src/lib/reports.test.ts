import { describe, expect, it } from 'vitest';
import { monthComparison, percentChange } from './reports';
import type { MonthlyReport } from '@/core/domain/report/report.types';

const report: MonthlyReport = {
    months: ['2026-09', '2026-10', '2026-11', '2026-12'],
    income: ['5000.00', '5000.00', '5200.00', '6000.00'],
    expense: ['3000.00', '3600.00', '3300.00', '4100.00'],
    categories: [
        { category: { id: 'm', name: 'Mercado', color: null }, values: ['900.00', '1000.00', '950.00', '1400.00'], total: '4250.00' },
        { category: { id: 'u', name: 'Uber', color: null }, values: ['100.00', '120.00', '150.00', '0.00'], total: '370.00' },
        { category: null, values: ['0.00', '0.00', '0.00', '0.00'], total: '0.00' },
    ],
};

describe('monthComparison', () => {
    it('dezembro contra novembro, com a média dos 3 meses anteriores', () => {
        const c = monthComparison(report, 3);
        expect(c).toMatchObject({
            month: '2026-12',
            previousMonth: '2026-11',
            income: 6000,
            expense: 4100,
            balance: 1900,
            prevBalance: 1900,
            averageExpense: 3300,
        });
        // mais mudança primeiro; sem movimento nos dois meses, some
        expect(c.categories.map((x) => [x.category?.name, x.diff])).toEqual([
            ['Mercado', 450],
            ['Uber', -150],
        ]);
    });

    it('primeiro mês não tem anterior nem média', () => {
        const c = monthComparison(report, 0);
        expect(c.previousMonth).toBeNull();
        expect(c.averageExpense).toBeNull();
        expect(c.prevExpense).toBe(0);
    });
});

describe('percentChange', () => {
    it('variação com uma casa e sem base zero', () => {
        expect(percentChange(4100, 3300)).toBe(24.2);
        expect(percentChange(100, 0)).toBeNull();
    });
});