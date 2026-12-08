import { describe, expect, it } from 'vitest';
import type { Forecast, ForecastMonth } from '@/core/domain/forecast/forecast.types';
import { forecastHasNoIncome } from './no-income-hint';

const month = (income: string) => ({ income }) as ForecastMonth;
const forecast = (...incomes: string[]) => ({ items: incomes.map(month) }) as Forecast;

describe('forecastHasNoIncome', () => {
    it('nenhuma entrada em nenhum mês', () => {
        expect(forecastHasNoIncome(forecast('0.00', '0.00', '0.00'))).toBe(true);
    });

    it('uma entrada em qualquer mês basta (ex.: 13º previsto)', () => {
        expect(forecastHasNoIncome(forecast('0.00', '0.00', '1500.00'))).toBe(false);
    });
});