import { describe, expect, it } from 'vitest';
import type { Account } from '@/core/domain/account/account.types';
import { FIXED_BILL_SUGGESTIONS, emergencyTarget, mainAccount, pendingSuggestions } from './onboarding';

const account = (over: Partial<Account>): Account => ({
    id: 'a',
    name: 'Conta',
    type: 'CHECKING',
    archived: false,
    initialBalance: '0.00',
    balance: '0.00',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...over,
});

describe('onboarding', () => {
    it('some com as sugestões que já viraram conta fixa, sem ligar para acento e maiúscula', () => {
        const names = pendingSuggestions(['aluguel', 'AGUA', ' Internet ']).map((s) => s.name);
        expect(names).not.toContain('Aluguel');
        expect(names).not.toContain('Água');
        expect(names).not.toContain('Internet');
        expect(names).toHaveLength(FIXED_BILL_SUGGESTIONS.length - 3);
    });

    it('reserva sugerida: 3 meses das contas fixas, arredondada para cima em R$ 10', () => {
        expect(emergencyTarget(1620)).toBe(4860);
        expect(emergencyTarget(1234.56)).toBe(3710);
        expect(emergencyTarget(0)).toBe(0);
    });

    it('conta principal: a conta corrente ativa mais antiga, nunca o cartão', () => {
        const accounts = [
            account({ id: 'card', type: 'CREDIT_CARD', createdAt: '2026-11-01T00:00:00.000Z' }),
            account({ id: 'nova', createdAt: '2026-12-05T00:00:00.000Z' }),
            account({ id: 'principal', createdAt: '2026-12-01T00:00:00.000Z' }),
            account({ id: 'arquivada', archived: true, createdAt: '2026-10-01T00:00:00.000Z' }),
        ];
        expect(mainAccount(accounts)?.id).toBe('principal');
        expect(mainAccount([account({ id: 'carteira', type: 'CASH' })])?.id).toBe('carteira');
        expect(mainAccount([])).toBeNull();
    });
});