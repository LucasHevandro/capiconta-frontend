/**
 * Contas dos simuladores (investir e meta). Funções puras, rodam na tela enquanto a pessoa digita.
 *
 * - Taxa constante no período: % ao ano convertida em % ao mês equivalente.
 * - Aporte no fim de cada mês; o valor inicial entra no mês 0.
 * - IR da renda fixa pela tabela regressiva, sobre o rendimento de cada aporte, pelo tempo que
 *   ele ficou aplicado (o mesmo critério do backend: irRateFor em dias corridos).
 */

const DAYS_PER_MONTH = 365 / 12;

/** Tabela regressiva do IR, por dias corridos: fração (0,225 = 22,5%). */
export function irRateFor(days: number): number {
    if (days <= 180) return 0.225;
    if (days <= 360) return 0.2;
    if (days <= 720) return 0.175;
    return 0.15;
}

/** % ao ano → taxa ao mês equivalente (fração). */
export function monthlyRate(annualPercent: number): number {
    return Math.pow(1 + annualPercent / 100, 1 / 12) - 1;
}

const cents = (value: number) => Math.round(value * 100 + (value >= 0 ? 1e-9 : -1e-9)) / 100;

export interface Scenario {
    /** Valor já aplicado no começo */
    initial: number;
    /** Aporte no fim de cada mês */
    monthly: number;
    /** % ao ano */
    annualRate: number;
    /** Isento de IR (LCI, LCA, poupança) */
    exempt: boolean;
}

/** Valor bruto e IR depois de `months` meses. */
function valueAt(s: Scenario, months: number) {
    const i = monthlyRate(s.annualRate);
    const g = (m: number) => Math.pow(1 + i, m);
    const ir = (gain: number, m: number) => (s.exempt ? 0 : gain * irRateFor(m * DAYS_PER_MONTH));

    let gross = s.initial * g(months);
    let tax = ir(s.initial * (g(months) - 1), months);
    for (let k = 1; k <= months; k++) {
        gross += s.monthly * g(months - k);
        tax += ir(s.monthly * (g(months - k) - 1), months - k);
    }
    return { gross, tax };
}

/** Líquido (depois do IR) se resgatar ao fim de `months` meses. */
export function netValue(s: Scenario, months: number): number {
    const { gross, tax } = valueAt(s, months);
    return cents(gross - tax);
}

/** Simulador de investimento: resultado no fim e a curva mês a mês (bruto e guardado). */
export function simulateInvestment(s: Scenario, months: number) {
    const points = Array.from({ length: months + 1 }, (_, m) => ({
        month: m,
        value: cents(valueAt(s, m).gross),
        invested: cents(s.initial + s.monthly * m),
    }));
    const { gross, tax } = valueAt(s, months);
    const invested = s.initial + s.monthly * months;
    return {
        points,
        invested: cents(invested),
        gross: cents(gross),
        gain: cents(gross - invested),
        ir: cents(tax),
        net: cents(gross - tax),
    };
}

/**
 * Quanto guardar por mês para ter `target` líquido em `months` meses, já contando o que está
 * guardado (`s.initial`). 0 se o guardado chega sozinho. Busca binária no aporte.
 */
export function monthlyNeeded(s: Omit<Scenario, 'monthly'>, target: number, months: number): number {
    if (months < 1) return Math.max(0, target - s.initial);
    if (netValue({ ...s, monthly: 0 }, months) >= target) return 0;
    let low = 0;
    let high = Math.max(target, 1);
    for (let step = 0; step < 60; step++) {
        const mid = (low + high) / 2;
        if (netValue({ ...s, monthly: mid }, months) >= target) high = mid;
        else low = mid;
    }
    return Math.ceil(high * 100) / 100;
}

/** Em quantos meses chega a `target` líquido; null se não chegar em `limit` meses. */
export function monthsToReach(s: Scenario, target: number, limit = 600): number | null {
    for (let m = 0; m <= limit; m++) {
        if (netValue(s, m) >= target) return m;
    }
    return null;
}

/** Meses de um AAAA-MM até outro (positivo se `to` vem depois). */
export function monthsBetween(from: string, to: string): number {
    const [fy, fm] = from.split('-').map(Number);
    const [ty, tm] = to.split('-').map(Number);
    return (ty - fy) * 12 + (tm - fm);
}