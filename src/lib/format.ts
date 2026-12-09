const brl = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});

/**
 * "1234.5" | 1234.5 → "R$ 1.234,50"; negativo → "−R$ 1.234,50".
 * O Intl usa o hífen ("-R$"), e o navegador pode quebrar a linha depois dele, deixando o sinal sozinho
 * no fim da linha. O sinal de menos (U+2212) não quebra antes do "R$" e é o sinal certo tipograficamente.
 */
export function formatBRL(value: string | number): string {
    return brl.format(Number(value)).replace('-', '\u2212');
}

/** Valor para preencher um campo de edição: "1234.5" → "1.234,50" */
export function formatAmountInput(value: string | number): string {
    return Number(value).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

/**
 * Lê valores digitados no jeito brasileiro: "312,40", "1.234,56", "R$ 50", "1234.56".
 * Devolve null se não for um número.
 */
export function parseBRL(input: string): number | null {
    let s = input.replace(/[R$\s]/g, '');
    if (!s) return null;

    if (s.includes(',')) {
        // vírgula é o decimal; pontos são milhar
        s = s.replace(/\./g, '').replace(',', '.');
    } else if ((s.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(s)) {
        // "1.234" ou "1.234.567": pontos de milhar
        s = s.replace(/\./g, '');
    }

    const value = Number(s);
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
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

/** "2027-12" → "dez/2027" */
export function monthShort(month: string): string {
    const [year, m] = month.split('-');
    return `${MONTHS[Number(m) - 1].slice(0, 3)}/${year}`;
}