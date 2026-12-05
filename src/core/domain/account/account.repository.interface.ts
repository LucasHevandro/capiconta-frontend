import type { Account, AccountInput } from './account.types';

export interface IAccountRepository {
    list(includeArchived?: boolean): Promise<Account[]>;
    create(input: AccountInput): Promise<Account>;
    update(id: string, input: Partial<AccountInput>): Promise<Account>;
    remove(id: string): Promise<void>;
}