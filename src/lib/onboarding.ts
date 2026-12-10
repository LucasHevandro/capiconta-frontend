import type { Account } from '@/core/domain/account/account.types';

/**
 * Peças do onboarding (/comecar): as contas fixas sugeridas e as contas que a tela faz.
 * As categorias são as que todo cadastro novo já recebe (Moradia, Assinaturas, Saúde, Outros).
 */

export interface FixedBillSuggestion {
    name: string;
    categoryName: string;
    /** Energia, água, gás: o valor muda todo mês */
    variable?: boolean;
}

export const FIXED_BILL_SUGGESTIONS: FixedBillSuggestion[] = [
    { name: 'Aluguel', categoryName: 'Moradia' },
    { name: 'Condomínio', categoryName: 'Moradia' },
    { name: 'Energia', categoryName: 'Moradia', variable: true },
    { name: 'Água', categoryName: 'Moradia', variable: true },
    { name: 'Gás', categoryName: 'Moradia', variable: true },
    { name: 'Internet', categoryName: 'Moradia' },
    { name: 'Celular', categoryName: 'Assinaturas' },
    { name: 'Streaming', categoryName: 'Assinaturas' },
    { name: 'Academia', categoryName: 'Saúde' },
    { name: 'Plano de saúde', categoryName: 'Saúde' },
    { name: 'Escola ou faculdade', categoryName: 'Outros' },
];

/** Para comparar nomes: sem acento, sem diferença de maiúsculas e espaços nas pontas. */
export const normalizeName = (text: string) =>
    text.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();

/** Sugestões que ainda não viraram conta fixa (pelo nome: "agua" já cobre "Água"). */
export function pendingSuggestions(existingDescriptions: string[]) {
    const existing = new Set(existingDescriptions.map(normalizeName));
    return FIXED_BILL_SUGGESTIONS.filter((s) => !existing.has(normalizeName(s.name)));
}

/** Reserva de emergência sugerida no onboarding: alguns meses das contas fixas, arredondado para cima em R$ 10. */
export function emergencyTarget(monthlyFixed: number, months = 3) {
    if (monthlyFixed <= 0) return 0;
    return Math.ceil((monthlyFixed * months) / 10) * 10;
}

/** A "Conta principal" do cadastro: a conta corrente ativa mais antiga, ou a primeira conta de dinheiro. */
export function mainAccount(accounts: Account[]) {
    const money = accounts
        .filter((a) => !a.archived && a.type !== 'CREDIT_CARD')
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return money.find((a) => a.type === 'CHECKING') ?? money[0] ?? null;
}