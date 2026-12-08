import { isCardAccount, type Account } from '@/core/domain/account/account.types';

/**
 * Opções de um <select> de conta, com contas e cartões em grupos separados. Escolher um
 * cartão muda o que acontece (vira compra na fatura), então a diferença tem que aparecer.
 */
export function AccountOptions({ accounts }: { accounts: Account[] }) {
    const money = accounts.filter((a) => !isCardAccount(a));
    const cards = accounts.filter((a) => isCardAccount(a));
    const option = (a: Account) => (
        <option key={a.id} value={a.id}>
            {a.name}
            {a.archived ? ' (arquivada)' : ''}
        </option>
    );
    if (cards.length === 0) return <>{money.map(option)}</>;
    return (
        <>
            {money.length > 0 && <optgroup label="Contas">{money.map(option)}</optgroup>}
            <optgroup label="Cartões">{cards.map(option)}</optgroup>
        </>
    );
}

/** A conta escolhida, se ela está entre as opções; senão a primeira (ex.: a padrão foi arquivada). */
export function pickAccount(accounts: Account[] | undefined, preferred: string | null | undefined) {
    const list = accounts ?? [];
    return list.find((a) => a.id === preferred) ?? list[0] ?? null;
}