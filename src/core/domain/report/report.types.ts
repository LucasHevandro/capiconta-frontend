export interface ReportCategory {
    id: string;
    name: string;
    color: string | null;
}

/** Entradas, saídas e gasto por categoria, mês a mês (do mais antigo ao atual). */
export interface MonthlyReport {
    months: string[];
    income: string[];
    expense: string[];
    /** category null = sem categoria */
    categories: { category: ReportCategory | null; values: string[]; total: string }[];
}

export interface NetWorthPoint {
    month: string;
    cash: string;
    /** Faturas em aberto: negativo */
    cards: string;
    investments: string;
    total: string;
}

export interface YearReport {
    year: number;
    income: string;
    expense: string;
    incomeByCategory: { category: ReportCategory | null; amount: string }[];
    expenseByCategory: { category: ReportCategory | null; amount: string }[];
    payslip: { count: number; gross: string; inss: string; irrf: string; net: string };
    investmentIncome: { dividends: string; jcp: string; reits: string; total: string };
}