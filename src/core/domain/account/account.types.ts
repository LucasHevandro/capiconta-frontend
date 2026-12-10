/** INVESTMENT: criada sozinha no primeiro investimento; o saldo é o dinheiro aplicado. */
export type AccountType = 'CHECKING' | 'SAVINGS' | 'CASH' | 'WALLET' | 'CREDIT_CARD' | 'INVESTMENT';

/** Tipos cadastrados em Configurações → Contas. Cartões ficam na tela Cartões. */
export const MONEY_ACCOUNT_TYPES = ['CHECKING', 'SAVINGS', 'CASH', 'WALLET'] as const;
export type MoneyAccountType = (typeof MONEY_ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
    CHECKING: 'Conta corrente',
    SAVINGS: 'Poupança',
    CASH: 'Dinheiro',
    WALLET: 'Conta digital',
    CREDIT_CARD: 'Cartão de crédito',
    INVESTMENT: 'Investimentos (valor aplicado)',
};

export interface Account {
    id: string;
    name: string;
    type: AccountType;
    archived: boolean;
    initialBalance: string;
    /** No cartão é negativo: quanto se deve */
    balance: string;
    createdAt: string;
}

export interface AccountInput {
    name: string;
    type?: MoneyAccountType;
    initialBalance?: number;
    archived?: boolean;
}

export const isCardAccount = (account: { type: AccountType } | null | undefined) =>
    account?.type === 'CREDIT_CARD';

export const isInvestmentAccount = (account: { type: AccountType } | null | undefined) =>
    account?.type === 'INVESTMENT';