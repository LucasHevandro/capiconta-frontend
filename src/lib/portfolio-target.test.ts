import { describe, expect, it } from 'vitest';
import { planContribution, targetsSum, type ClassPosition } from './portfolio-target';

const carteira: ClassPosition[] = [
    { class: 'FIXED_INCOME', value: 18400, target: 40 },
    { class: 'STOCKS', value: 9800, target: 25 },
    { class: 'REIT', value: 6100, target: 15 },
    { class: 'INTERNATIONAL', value: 1900, target: 15 },
    { class: 'CRYPTO', value: 2300, target: 5 },
];

const amounts = (lines: { amount: number }[]) => lines.map((l) => l.amount);
const sum = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x, 0) * 100) / 100;

describe('planContribution', () => {
    it('aporte pequeno vai todo para a classe mais atrasada', () => {
        const plan = planContribution(carteira, 500);
        expect(amounts(plan)).toEqual([0, 0, 0, 500, 0]);
        expect(plan[3].before).toBeCloseTo(4.94, 2);
        expect(plan[3].after).toBeCloseTo(6.15, 2);
    });

    it('aporte maior chega na segunda e na terceira mais atrasadas', () => {
        const plan = planContribution(carteira, 5000);
        const [rf, acoes, fii, intl, cripto] = amounts(plan);
        expect(rf).toBe(0);
        expect(cripto).toBe(0);
        expect(acoes).toBeGreaterThan(0);
        expect(fii).toBeGreaterThan(0);
        expect(intl).toBeGreaterThan(acoes);
        expect(sum(amounts(plan))).toBe(5000);
        // As que receberam ficam na mesma fração da meta
        expect(plan[1].after / 25).toBeCloseTo(plan[3].after / 15, 4);
        expect(plan[2].after / 15).toBeCloseTo(plan[3].after / 15, 4);
    });

    it('aporte grande o bastante deixa tudo na meta', () => {
        // Só compras: com 46.000 no total a renda fixa já é 40% exatos
        const plan = planContribution(carteira, 46000 - 38500);
        plan.forEach((l) => expect(l.after).toBeCloseTo(l.target, 6));
    });

    it('carteira vazia divide pelas metas', () => {
        const vazia = carteira.map((c) => ({ ...c, value: 0 }));
        expect(amounts(planContribution(vazia, 1000))).toEqual([400, 250, 150, 150, 50]);
    });

    it('fecha os centavos e nunca dá para meta zero', () => {
        const plan = planContribution(
            [
                { class: 'FIXED_INCOME', value: 0, target: 33.33 },
                { class: 'STOCKS', value: 0, target: 33.33 },
                { class: 'REIT', value: 0, target: 33.34 },
                { class: 'CRYPTO', value: 5000, target: 0 },
            ],
            100,
        );
        expect(sum(amounts(plan))).toBe(100);
        expect(plan[3].amount).toBe(0);
        plan.forEach((l) => expect(Number.isInteger(Math.round(l.amount * 100))).toBe(true));
    });

    it('sem valor ou sem metas, nada é sugerido', () => {
        expect(sum(amounts(planContribution(carteira, 0)))).toBe(0);
        expect(sum(amounts(planContribution(carteira.map((c) => ({ ...c, target: 0 })), 500)))).toBe(0);
    });
});

describe('targetsSum', () => {
    it('soma sem lixo de ponto flutuante', () => {
        expect(targetsSum([33.33, 33.33, 33.34])).toBe(100);
        expect(targetsSum([40, 25, 15, 10, 5])).toBe(95);
    });
});