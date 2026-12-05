const brl = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});

/** "1234.5" | 1234.5 → "R$ 1.234,50" */
export function formatBRL(value: string | number): string {
    return brl.format(Number(value));
}

const MONTHS = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Mês atual (AAAA-MM) no horário do navegador. */
export function currentMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Hoje (AAAA-MM-DD) no horário do navegador. */
export function todayISO(): string {
    const now = new Date();
    return `${currentMonth()}-${String(now.getDate()).padStart(2, '0')}`;
}

/** "2026-12" → "Dezembro 2026" */
export function monthLabel(month: string): string {
    const [year, m] = month.split('-').map(Number);
    const name = MONTHS[m - 1];
    return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

/** "2026-12" → "dezembro" */
export function monthName(month: string): string {
    return MONTHS[Number(month.split('-')[1]) - 1];
}

/** Soma meses: ("2026-12", 1) → "2027-01" */
export function shiftMonth(month: string, delta: number): string {
    const [year, m] = month.split('-').map(Number);
    const date = new Date(Date.UTC(year, m - 1 + delta, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function isValidMonth(value: string | null | undefined): value is string {
    return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** "2026-12-04" → "04/12" */
export function formatDayMonth(date: string): string {
    const [, month, day] = date.split('-');
    return `${day}/${month}`;
}