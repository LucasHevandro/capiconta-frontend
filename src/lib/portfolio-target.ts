import type { PortfolioClass } from '@/core/domain/investment/investment.types';

export interface ClassPosition {
    class: PortfolioClass;
    /** Valor de hoje na classe */
    value: number;
    /** Meta em % da carteira (0 a 100) */
    target: number;
}

export interface ContributionLine {
    class: PortfolioClass;
    /** Quanto comprar nesta classe */
    amount: number;
    /** % da carteira antes e depois do aporte */
    before: number;
    after: number;
    target: number;
}

/**
 * Divide um aporte entre as classes da carteira ideal, só com compras (nada é vendido).
 *
 * O dinheiro vai primeiro para a classe mais atrasada em relação à própria meta. Quando ela
 * alcança a segunda mais atrasada, as duas recebem juntas, e assim por diante: no fim, toda
 * classe que recebeu fica na mesma fração da sua meta. Classe com meta 0 nunca recebe.
 *
 * Devolve uma linha por classe, na ordem recebida; a soma de amount é exatamente o aporte,
 * em centavos.
 */
export function planContribution(classes: ClassPosition[], amount: number): ContributionLine[] {
    const cents = Math.round(amount * 100);
    const current = classes.reduce((sum, c) => sum + c.value, 0);
    const total = current + cents / 100;
    const weights = classes.map((c) => Math.max(0, c.target) / 100);

    let raw: number[];
    if (cents <= 0 || weights.every((w) => w === 0)) {
        raw = classes.map(() => 0);
    } else {
        // Nível L: cada classe que recebe termina com meta × L. Acha L com sum(max(valor, meta × L)) = total
        const filled = (level: number) =>
            classes.reduce((sum, c, i) => sum + Math.max(c.value, weights[i] * level), 0);
        let low = 0;
        let high = total / Math.min(...weights.filter((w) => w > 0));
        for (let step = 0; step < 100; step++) {
            const mid = (low + high) / 2;
            if (filled(mid) < total) low = mid;
            else high = mid;
        }
        raw = classes.map((c, i) => Math.max(0, weights[i] * high - c.value));
    }

    // Centavos: arredonda para baixo e reparte a sobra pelas maiores partes
    const rawSum = raw.reduce((sum, x) => sum + x, 0);
    const scaled = rawSum > 0 ? raw.map((x) => (x / rawSum) * cents) : raw;
    const result = scaled.map((x) => Math.floor(x));
    let rest = cents - result.reduce((sum, x) => sum + x, 0);
    const order = scaled
        .map((x, i) => ({ i, frac: x - Math.floor(x), x }))
        .filter((o) => o.x > 0)
        .sort((a, b) => b.frac - a.frac || b.x - a.x);
    for (let k = 0; rest > 0 && order.length > 0; k++, rest--) result[order[k % order.length].i] += 1;

    return classes.map((c, i) => {
        const bought = result[i] / 100;
        return {
            class: c.class,
            amount: bought,
            before: current > 0 ? (c.value / current) * 100 : 0,
            after: total > 0 ? ((c.value + bought) / total) * 100 : 0,
            target: c.target,
        };
    });
}

/** Soma das metas como o usuário digitou, para o aviso "faltam X pontos". */
export function targetsSum(values: number[]): number {
    return Math.round(values.reduce((sum, v) => sum + v, 0) * 100) / 100;
}