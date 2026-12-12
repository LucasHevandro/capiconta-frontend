/**
 * Tabelas do INSS (empregado) e do IRRF mensal, para o holerite recalcular na tela enquanto a
 * pessoa digita. As mesmas do backend (src/recurrences/tax-tables.ts): o servidor recalcula ao salvar.
 *
 * 2026: INSS pela Portaria Interministerial MPS/MF nº 13/2026; IRRF pela tabela mensal vigente
 * desde maio de 2025, com o redutor da Lei nº 15.270/2025.
 */

interface Band {
    /** Limite superior da faixa; null = sem limite */
    upTo: number | null;
    rate: number;
    /** IRRF: parcela a deduzir */
    deduction?: number;
}

export interface TaxTable {
    /** Primeiro e último mês (AAAA-MM) em que vale */
    from: string;
    until: string | null;
    inss: Band[];
    irrf: Band[];
    dependent: number;
    simplified: number;
    reducer: { exemptUpTo: number; maxReduction: number; partialUpTo: number; a: number; b: number } | null;
}

export const TAX_TABLES: TaxTable[] = [
    {
        from: '2026-01',
        until: '2026-12',
        inss: [
            { upTo: 1621.0, rate: 0.075 },
            { upTo: 2902.84, rate: 0.09 },
            { upTo: 4354.27, rate: 0.12 },
            { upTo: 8475.55, rate: 0.14 },
        ],
        irrf: [
            { upTo: 2428.8, rate: 0, deduction: 0 },
            { upTo: 2826.65, rate: 0.075, deduction: 182.16 },
            { upTo: 3751.05, rate: 0.15, deduction: 394.16 },
            { upTo: 4664.68, rate: 0.225, deduction: 675.49 },
            { upTo: null, rate: 0.275, deduction: 908.73 },
        ],
        dependent: 189.59,
        simplified: 607.2,
        reducer: { exemptUpTo: 5000, maxReduction: 312.89, partialUpTo: 7350, a: 978.62, b: 0.133145 },
    },
];

/** Arredonda o valor exato da conta: 1621 × 0,075 = 121,575 → 121,58. */
const money = (value: number) => Math.round(value * 100 + (value >= 0 ? 1e-6 : -1e-6)) / 100;

/** Tabela do mês (AAAA-MM); sem tabela para o mês, a mais próxima, com exact = false. */
export function taxTableFor(month?: string): { table: TaxTable; exact: boolean } {
    const target = month ?? new Date().toISOString().slice(0, 7);
    const exact = TAX_TABLES.find((t) => target >= t.from && (t.until === null || target <= t.until));
    if (exact) return { table: exact, exact: true };
    const sorted = [...TAX_TABLES].sort((a, b) => a.from.localeCompare(b.from));
    return { table: target < sorted[0].from ? sorted[0] : sorted[sorted.length - 1], exact: false };
}

/** INSS do empregado: cada faixa com a sua alíquota, até o teto. */
export function inssFor(gross: number, table: TaxTable): number {
    let previous = 0;
    let total = 0;
    for (const band of table.inss) {
        if (gross <= previous) break;
        const top = band.upTo ?? gross;
        total += (Math.min(gross, top) - previous) * band.rate;
        previous = top;
    }
    return money(Math.max(total, 0));
}

/** IRRF: base = bruto − maior entre (INSS + dependentes) e o simplificado; tabela; redutor sobre o bruto. */
export function irrfFor(gross: number, inss: number, dependents: number, table: TaxTable): number {
    const legal = inss + Math.max(0, dependents) * table.dependent;
    const base = Math.max(0, gross - Math.max(legal, table.simplified));
    const band = table.irrf.find((b) => b.upTo === null || base <= b.upTo) ?? table.irrf[table.irrf.length - 1];
    const tax = money(Math.max(0, base * band.rate - (band.deduction ?? 0)));

    let reduction = 0;
    const r = table.reducer;
    if (r && tax > 0) {
        if (gross <= r.exemptUpTo) reduction = Math.min(tax, r.maxReduction);
        else if (gross <= r.partialUpTo) reduction = Math.min(tax, Math.max(0, r.a - r.b * gross));
    }
    return money(Math.max(0, tax - reduction));
}

/** INSS e IRRF a partir do bruto; `inss` corrigido pela pessoa entra na base do IRRF. */
export function payslipTaxes(gross: number, options: { dependents?: number; month?: string; inss?: number | null } = {}) {
    const { table, exact } = taxTableFor(options.month);
    const inss = options.inss ?? inssFor(gross, table);
    return { inss, irrf: irrfFor(gross, inss, options.dependents ?? 0, table), exact, year: table.from.slice(0, 4) };
}