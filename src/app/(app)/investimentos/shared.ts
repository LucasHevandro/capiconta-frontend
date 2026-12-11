import { cn } from '@/lib/utils';
import { isCardAccount, isInvestmentAccount, type Account } from '@/core/domain/account/account.types';

/** Botão de escolha em pílula (tipo de ativo, indexador, tipo de provento). */
export const pillClass = (active: boolean) =>
    cn(
        'h-9 rounded-full border px-3.5 text-[13px] font-semibold',
        active
            ? 'border-forest bg-forest text-white dark:border-brand dark:bg-brand dark:text-forest'
            : 'border-field bg-surface hover:border-brand-strong',
    );

/** Contas de onde o dinheiro sai ou para onde volta: ativas, sem cartões e sem a conta Investimentos. */
export const cashAccountsOf = (accounts: Account[] | undefined) =>
    (accounts ?? []).filter((a) => !isCardAccount(a) && !isInvestmentAccount(a) && !a.archived);