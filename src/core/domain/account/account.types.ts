export type AccountType = 'CHECKING' | 'SAVINGS' | 'CASH' | 'WALLET';

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
    CHECKING: 'Conta corrente',
    SAVINGS: 'Poupança',
    CASH: 'Dinheiro',
    WALLET: 'Conta digital',
};

export interface Account {
    id: string;
    name: string;
    type: AccountType;
    archived: boolean;
    initialBalance: string;
    balance: string;
    createdAt: string;
}

export interface AccountInput {
    name: string;
    type?: AccountType;
    initialBalance?: number;
    archived?: boolean;
}