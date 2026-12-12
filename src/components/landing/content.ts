/** Textos da página de apresentação. Os números das prévias são exemplos, não dados de ninguém. */

export interface LandingFeature {
    tag: string;
    title: string;
    text: string;
    points: string[];
    card: { label: string; value: string; sub: string };
    rows: { label: string; value: string; percent: number; color: string }[];
}

export const FEATURES: LandingFeature[] = [
    {
        tag: 'Previsão e contas fixas',
        title: 'Veja os próximos meses antes de chegarem.',
        text: 'Cadastre o que se repete e o Capiconta monta a previsão: quanto entra, quanto sai e quanto sobra em cada mês.',
        points: [
            'Salário pelo holerite, com INSS e IRRF calculados pela tabela',
            'Contas fixas com lembrete do vencimento',
            'Fatura do cartão e parcelas já entram na conta',
        ],
        card: { label: 'Sobra prevista', value: 'R$ 1.284,50', sub: 'em dezembro' },
        rows: [
            { label: 'Janeiro', value: 'R$ 1.410,00', percent: 70, color: '#0F8F7A' },
            { label: 'Fevereiro', value: 'R$ 1.655,30', percent: 82, color: '#0F8F7A' },
            { label: 'Março', value: 'R$ 2.020,10', percent: 100, color: '#0F8F7A' },
        ],
    },
    {
        tag: 'Dívidas e plano de quitação',
        title: 'Descubra quando você fica livre das dívidas.',
        text: 'Junte empréstimos, consignado e cartão parcelado num plano só e veja quanto de juros você economiza pagando um pouco a mais.',
        points: [
            'Escolha: maior juro primeiro ou menor saldo primeiro',
            'Simule um extra por mês ou o 13º',
            'Consignado descontado direto do holerite',
        ],
        card: { label: 'Livre das dívidas em', value: 'ago/2028', sub: 'só com as parcelas, seria em mar/2031' },
        rows: [
            { label: 'Cartão parcelado', value: 'mai/2027', percent: 30, color: '#E0643A' },
            { label: 'Empréstimo pessoal', value: 'jan/2028', percent: 65, color: '#E0643A' },
            { label: 'Consignado', value: 'ago/2028', percent: 100, color: '#E0643A' },
        ],
    },
    {
        tag: 'Metas e investimentos',
        title: 'Guarde com propósito e veja o dinheiro render.',
        text: 'Ligue seus investimentos às metas e acompanhe a carteira com renda fixa pelo CDI, ações e fundos da B3 e cripto.',
        points: [
            'Rentabilidade da carteira comparada ao CDI',
            'Quanto guardar por mês para cada meta',
            'Simulador de investimento com IR já descontado',
        ],
        card: { label: 'Reserva de emergência', value: 'R$ 12.400,00', sub: 'de R$ 30.000,00 · guarde R$ 1.272,35 por mês' },
        rows: [
            { label: 'Renda fixa', value: 'R$ 26.540,00', percent: 100, color: '#0F8F7A' },
            { label: 'Ações', value: 'R$ 9.180,40', percent: 35, color: '#1D5FD1' },
            { label: 'FIIs', value: 'R$ 7.320,75', percent: 28, color: '#7C5CC4' },
        ],
    },
    {
        tag: 'Cartões e orçamento',
        title: 'Controle a fatura e o limite de cada categoria.',
        text: 'Cada compra no cartão cai na fatura certa, com as parcelas nos meses seguintes. O orçamento avisa quando uma categoria está perto do limite.',
        points: [
            'Faturas por mês, com fechamento e vencimento',
            'Compras parceladas distribuídas sozinhas',
            'Limite por categoria com o quanto já foi gasto',
        ],
        card: { label: 'Fatura de dezembro', value: 'R$ 1.468,27', sub: 'fecha dia 3 · vence dia 10' },
        rows: [
            { label: 'Mercado', value: '82% do limite', percent: 82, color: '#8A6A00' },
            { label: 'Transporte', value: '45% do limite', percent: 45, color: '#8A6A00' },
            { label: 'Lazer', value: '96% do limite', percent: 96, color: '#E0643A' },
        ],
    },
];

export const MARQUEE = ['Previsão', 'Contas fixas', 'Holerite', 'Dívidas', 'Metas', 'Investimentos', 'Cartões', 'Orçamento'];

export const EXTRAS = [
    { title: 'Lançamentos', text: 'Entradas, saídas e transferências entre contas, com categorias.' },
    { title: 'Simuladores', text: 'Faça as contas de investir, de uma meta ou de quitar dívidas antes de decidir.' },
    { title: 'Lembretes', text: 'Notificações das contas que vencem, direto no celular.' },
    { title: 'Instala como app', text: 'Adicione à tela inicial do celular e use como um aplicativo.' },
    { title: 'Tema escuro', text: 'Claro, escuro ou o mesmo do seu aparelho.' },
    { title: 'Entrar com Google', text: 'Crie a conta com e-mail e senha ou com a sua conta Google.' },
];