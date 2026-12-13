import type { MonthlyReport, ReportCategory } from '@/core/domain/report/report.types';

export interface CategoryChange {
    category: ReportCategory | null;
    current: number;
    previous: number;
    /** current − previous */
    diff: number;
}

const cents = (v: number) => Math.round(v * 100) / 100;

/**
 * Um mês contra o anterior: entradas, saídas, sobra e o que mudou em cada categoria.
 * As categorias vêm das que mais mudaram para as que menos mudaram.
 */
export function monthComparison(report: MonthlyReport, index: number) {
    const at = (list: string[], i: number) => (i >= 0 ? Number(list[i] ?? 0) : 0);
    const prev = index - 1;
    const income = at(report.income, index);
    const expense = at(report.expense, index);
    const prevIncome = at(report.income, prev);
    const prevExpense = at(report.expense, prev);

    // Média de gasto dos até 3 meses anteriores: o "normal" recente
    const before = [prev, prev - 1, prev - 2].filter((i) => i >= 0);
    const average = before.length ? cents(before.reduce((s, i) => s + at(report.expense, i), 0) / before.length) : null;

    const categories: CategoryChange[] = report.categories
        .map((c) => {
            const current = at(c.values, index);
            const previous = at(c.values, prev);
            return { category: c.category, current, previous, diff: cents(current - previous) };
        })
        .filter((c) => c.current > 0 || c.previous > 0)
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

    return {
        month: report.months[index],
        previousMonth: prev >= 0 ? report.months[prev] : null,
        income,
        expense,
        balance: cents(income - expense),
        prevIncome,
        prevExpense,
        prevBalance: cents(prevIncome - prevExpense),
        averageExpense: average,
        categories,
    };
}

/** Variação em %, ou null quando não dá para comparar (base zero). */
export function percentChange(current: number, previous: number): number | null {
    if (previous === 0) return null;
    return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}