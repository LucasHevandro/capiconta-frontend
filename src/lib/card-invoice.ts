import { shiftMonth } from './format';

/**
 * Mesmas regras do backend (src/cards/invoice.ts), para mostrar no formulário
 * em qual fatura a compra vai cair antes de salvar.
 * A fatura é identificada pelo mês em que VENCE.
 */
export interface CardCycle {
    closingDay: number;
    dueDay: number;
}

/** Dia no mês, limitado ao último dia: dia 31 em fevereiro vira 28/29. */
export function dayInMonth(month: string, day: number): string {
    const [year, m] = month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
    return `${month}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
}

export function closingDateFor(invoiceMonth: string, cycle: CardCycle): string {
    const closingMonth = cycle.dueDay > cycle.closingDay ? invoiceMonth : shiftMonth(invoiceMonth, -1);
    return dayInMonth(closingMonth, cycle.closingDay);
}

export function dueDateForInvoice(invoiceMonth: string, cycle: CardCycle): string {
    return dayInMonth(invoiceMonth, cycle.dueDay);
}

/** Fatura em que cai uma compra feita na data: a primeira que fecha depois dela. */
export function invoiceMonthFor(date: string, cycle: CardCycle): string {
    let month = date.slice(0, 7);
    for (let i = 0; i < 4; i++) {
        if (date < closingDateFor(month, cycle)) return month;
        month = shiftMonth(month, 1);
    }
    return month;
}

/** Divide o total em parcelas iguais; os centavos que sobram vão na primeira. */
export function splitInstallments(total: number, count: number) {
    const totalCents = Math.round(total * 100);
    const base = Math.floor(totalCents / count);
    return { first: (totalCents - base * (count - 1)) / 100, other: base / 100 };
}