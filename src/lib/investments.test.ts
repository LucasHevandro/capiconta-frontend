import { describe, expect, it } from 'vitest';
import type { Investment } from '@/core/domain/investment/investment.types';
import {
    assetSubtitle,
    assetTitle,
    currentValue,
    formatPercent,
    formatQuantity,
    formatSignedBRL,
    formatUnitPrice,
    parseDecimal,
    previewBuy,
    previewSell,
    resultWithIncomes,
    rateLabel,
    resultPercent,
} from './investments';

const base: Investment = {
    id: '1',
    kind: 'STOCK',
    name: 'Itaúsa',
    ticker: 'ITSA4',
    issuer: null,
    indexer: null,
    rate: null,
    maturityDate: null,
    taxExempt: false,
    portfolioClass: 'STOCKS',
    goal: null,
    archived: false,
    notes: null,
    position: { quantity: '400', averagePrice: '9.310000', invested: '3724.00', value: '4180.00', gain: '456.00', realized: '0.00', incomes: '0.00' },
    quote: { price: '10.45', quotedAt: '2026-12-08T21:07:00.000Z', name: 'Itaúsa' },
    fixedIncome: null,
    firstDate: '2026-03-15',
    createdAt: '2026-03-15T12:00:00.000Z',
};

describe('formatPercent', () => {
    it('sinal de mais, menos tipográfico e vírgula', () => {
        expect(formatPercent(1.07)).toBe('+1,07%');
        expect(formatPercent(-4.8)).toBe('\u22124,80%');
        expect(formatPercent(12.2, { signed: false, digits: 1 })).toBe('12,2%');
        expect(formatPercent(0)).toBe('0,00%');
        expect(formatPercent(-0.001)).toBe('0,00%'); // não mostra "−0,00%"
    });
});

describe('formatos de valor', () => {
    it('BRL com sinal', () => {
        expect(formatSignedBRL('512.4')).toBe('+R$\u00a0512,40');
        expect(formatSignedBRL(-10)).toBe('\u2212R$\u00a010,00');
    });

    it('quantidade e preço unitário', () => {
        expect(formatQuantity('0.0042')).toBe('0,0042');
        expect(formatQuantity('1400')).toBe('1.400');
        expect(formatUnitPrice('10.45')).toBe('R$\u00a010,45');
        expect(formatUnitPrice('0.000123')).toBe('R$ 0,000123');
    });
});

describe('rateLabel', () => {
    it('cada indexador', () => {
        expect(rateLabel('CDI', '110')).toBe('110% do CDI');
        expect(rateLabel('IPCA', '6.8')).toBe('IPCA + 6,8%');
        expect(rateLabel('PREFIXED', '13.5')).toBe('13,5% a.a.');
        expect(rateLabel(null, null)).toBe('');
    });
});

describe('ativo na lista', () => {
    it('ação: código e quantidade com cotação', () => {
        expect(assetTitle(base)).toBe('ITSA4');
        expect(assetSubtitle(base)).toBe('400 ações · R$\u00a010,45');
    });

    it('FII com uma cota e sem cotação', () => {
        const fii = { ...base, kind: 'REIT' as const, ticker: 'MXRF11', quote: null, position: { ...base.position, quantity: '1', value: null } };
        expect(assetSubtitle(fii)).toBe('1 cota · sem cotação ainda');
        expect(currentValue(fii)).toEqual({ value: 3724, estimated: true });
        expect(resultPercent(fii)).toBeNull();
    });

    it('renda fixa: nome, taxa, isenção e vencimento', () => {
        const lci = { ...base, kind: 'FIXED_INCOME' as const, ticker: null, name: 'LCI Nubank', indexer: 'CDI' as const, rate: '95', taxExempt: true, maturityDate: '2028-02-10' };
        expect(assetTitle(lci)).toBe('LCI Nubank');
        expect(assetSubtitle(lci)).toBe('95% do CDI · isento de IR · vence 10/02/2028');
    });

    it('cripto: nome da moeda', () => {
        const btc = { ...base, kind: 'CRYPTO' as const, ticker: 'bitcoin', name: 'Bitcoin', position: { ...base.position, quantity: '0.0042' }, quote: { price: '496190', quotedAt: '', name: 'Bitcoin' } };
        expect(assetTitle(btc)).toBe('Bitcoin');
        expect(assetSubtitle(btc)).toBe('0,0042 BTC · R$\u00a0496.190,00');
    });

    it('resultado em %', () => {
        expect(resultPercent(base)).toBeCloseTo(12.245, 2);
    });
});

describe('parseDecimal', () => {
    it('vírgula decimal, ponto de milhar e cripto com 8 casas', () => {
        expect(parseDecimal('0,0042')).toBe(0.0042);
        expect(parseDecimal('0.0042')).toBe(0.0042);
        expect(parseDecimal('1.400')).toBe(1400);
        expect(parseDecimal('1.234,56')).toBe(1234.56);
        expect(parseDecimal('R$ 10,45')).toBe(10.45);
        expect(parseDecimal('0,123456789')).toBe(0.12345679);
        expect(parseDecimal('10,456', 2)).toBe(10.46);
    });

    it('lixo vira null', () => {
        expect(parseDecimal('')).toBeNull();
        expect(parseDecimal('abc')).toBeNull();
        expect(parseDecimal('1-2')).toBeNull();
        expect(parseDecimal(',')).toBeNull();
    });
});

describe('prévias e resultado com proventos', () => {
    it('resultado com proventos soma o recebido', () => {
        const withIncomes = { ...base, position: { ...base.position, incomes: '214.80' } };
        // (4180 − 3724 + 214,80) / 3724 = 18,01%
        expect(resultWithIncomes(withIncomes)).toBeCloseTo(18.01, 2);
        expect(resultWithIncomes({ ...base, position: { ...base.position, value: null } })).toBeNull();
    });

    it('compra: novo preço médio com taxas', () => {
        const p = previewBuy(base.position, 100, 10.45, 0);
        expect(p.total).toBe(1045);
        expect(p.averagePrice).toBeCloseTo((3724 + 1045) / 500, 6); // 9,538
    });

    it('venda: total menos taxas e resultado pelo preço médio', () => {
        expect(previewSell(base.position, 100, 10.45, 2)).toEqual({ total: 1043, result: 112 });
    });
});

