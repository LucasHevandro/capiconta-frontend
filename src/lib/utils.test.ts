import { describe, expect, it } from 'vitest';
import { getErrorMessage } from './utils';

/** FF4 do code review: mensagens em português para falhas que não vêm das regras do app. */
describe('getErrorMessage', () => {
    it.each([
        ['sem conexão', { code: 'ERR_NETWORK' }, 'Não foi possível conectar'],
        ['timeout', { code: 'ECONNABORTED' }, 'demorou para responder'],
        ['limite de requisições', { response: { status: 429, data: { message: 'ThrottlerException: Too Many Requests' } } }, 'Muitas tentativas'],
        ['erro do servidor', { response: { status: 500, data: { message: 'Internal server error' } } }, 'O servidor teve um problema'],
    ])('%s', (_case, error, text) => {
        expect(getErrorMessage(error)).toContain(text);
    });

    it('regras do app: usa a mensagem da API', () => {
        expect(getErrorMessage({ response: { status: 409, data: { message: 'Esta fatura não tem valor a pagar.' } } })).toBe(
            'Esta fatura não tem valor a pagar.',
        );
        expect(getErrorMessage({ response: { status: 400, data: { message: ['Escolha a conta.'] } } })).toBe(
            'Escolha a conta.',
        );
    });

    it('sem mensagem: usa a padrão de quem chamou', () => {
        expect(getErrorMessage(new Error('x'), 'Não foi possível salvar')).toBe('Não foi possível salvar');
    });
});