import { describe, expect, it } from 'vitest';
import { decodeStatement, guessCategory, parseAmount, parseDate, parseStatement } from './statement-import';

describe('parseAmount', () => {
    it('formatos brasileiros e internacionais', () => {
        expect(parseAmount('1.234,56')).toBe(1234.56);
        expect(parseAmount('-R$ 12,90')).toBe(-12.9);
        expect(parseAmount('1234.56')).toBe(1234.56);
        expect(parseAmount('-12.5')).toBe(-12.5);
        expect(parseAmount('(30,00)')).toBe(-30);
        expect(parseAmount('1.000.000')).toBe(1000000);
        expect(parseAmount('abc')).toBeNull();
    });
});

describe('parseDate', () => {
    it('dd/mm/aaaa, ISO e OFX', () => {
        expect(parseDate('05/12/2026')).toBe('2026-12-05');
        expect(parseDate('5/1/26')).toBe('2026-01-05');
        expect(parseDate('2026-12-05')).toBe('2026-12-05');
        expect(parseDate('20261205120000[-3:BRT]')).toBe('2026-12-05');
        expect(parseDate('31/02/2026')).toBeNull();
    });
});

describe('parseStatement', () => {
    it('OFX em SGML', () => {
        const ofx = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203<TRNAMT>-42.90<FITID>1<MEMO>Compra no débito - Padaria Pão Quente
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261201<TRNAMT>5000.00<FITID>2<NAME>SALARIO COAMO
</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
        expect(parseStatement('extrato.ofx', ofx)).toEqual({
            format: 'OFX',
            rows: [
                { date: '2026-12-01', amount: 5000, description: 'SALARIO COAMO' },
                { date: '2026-12-03', amount: -42.9, description: 'Compra no débito - Padaria Pão Quente' },
            ],
        });
    });

    it('CSV da conta (vírgula, valor com ponto)', () => {
        const csv = 'Data,Valor,Identificador,Descrição\n01/12/2026,-12.50,abc,"Uber, viagem"\n02/12/2026,300.00,def,Pix recebido';
        expect(parseStatement('nubank.csv', csv)?.rows).toEqual([
            { date: '2026-12-01', amount: -12.5, description: 'Uber, viagem' },
            { date: '2026-12-02', amount: 300, description: 'Pix recebido' },
        ]);
    });

    it('CSV com ponto e vírgula, débito e crédito separados, linha de saldo e cabeçalho mais abaixo', () => {
        const csv =
            'Extrato conta corrente\nAgência;1234\n\nData Lançamento;Histórico;Débito;Crédito;Saldo\n' +
            '03/12/2026;Saldo anterior;;;1.000,00\n04/12/2026;Farmácia Vida;45,30;;954,70\n05/12/2026;Pix João;;100,00;1.054,70';
        expect(parseStatement('inter.csv', csv)?.rows).toEqual([
            { date: '2026-12-04', amount: -45.3, description: 'Farmácia Vida' },
            { date: '2026-12-05', amount: 100, description: 'Pix João' },
        ]);
    });

    it('arquivo sem lançamentos reconhecíveis', () => {
        expect(parseStatement('x.csv', 'nome,idade\nana,3')).toBeNull();
    });

    it('decodifica Windows-1252', () => {
        const bytes = new Uint8Array([0x46, 0x61, 0x72, 0x6d, 0xe1, 0x63, 0x69, 0x61]);
        expect(decodeStatement(bytes.buffer)).toBe('Farmácia');
    });
});

describe('guessCategory', () => {
    const categories = [
        { id: 'tr', name: 'Transporte', kind: 'EXPENSE' as const },
        { id: 'me', name: 'Mercado', kind: 'EXPENSE' as const },
        { id: 'sa', name: 'Salário', kind: 'INCOME' as const },
    ];
    it('histórico primeiro, depois palavras conhecidas', () => {
        const history = [{ description: 'Supermercado Bom Preço', type: 'EXPENSE', categoryId: 'me' }];
        expect(guessCategory('SUPERMERCADO BOM PRECO', 'EXPENSE', categories, history)).toBe('me');
        expect(guessCategory('UBER *TRIP', 'EXPENSE', categories, [])).toBe('tr');
        expect(guessCategory('SALARIO COAMO', 'INCOME', categories, [])).toBe('sa');
        expect(guessCategory('Loja XPTO', 'EXPENSE', categories, [])).toBeUndefined();
    });
});