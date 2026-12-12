import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, List, Mail, Section } from '@/components/legal/legal-page';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
    title: 'Termos de uso | Capiconta',
    description: 'As regras para usar o Capiconta: o que o app faz, o que ele não faz e as responsabilidades de cada lado.',
};

const link = 'font-semibold text-brand hover:underline';

export default function TermsPage() {
    return (
        <LegalPage
            title="Termos de uso"
            lead="As regras para usar o Capiconta. Ao criar uma conta, você concorda com estes termos e com a política de privacidade."
        >
            <Section title="Quem oferece o serviço">
                <p>
                    O Capiconta ({LEGAL.site}) é oferecido por <strong>{LEGAL.controller}</strong>, pessoa física. Contato:{' '}
                    <Mail subject="Termos de uso" />.
                </p>
            </Section>

            <Section title="O que é o Capiconta">
                <p>
                    Um app gratuito para organizar as finanças pessoais: registrar lançamentos, contas, cartões, contas fixas,
                    holerite, orçamentos, metas, dívidas e investimentos, e ver previsões e simulações a partir do que você
                    registrou.
                </p>
                <p>
                    O Capiconta <strong>não é banco nem instituição financeira</strong>. Ele não movimenta dinheiro, não faz
                    pagamentos, não compra nem vende investimentos e não se conecta às suas contas bancárias. Tudo o que aparece no
                    app vem do que você mesmo registra.
                </p>
            </Section>

            <Section title="Cálculos são estimativas, não recomendação">
                <p>
                    Previsões, simulações, plano de quitação de dívidas, carteira ideal e divisão de aportes, cálculo de INSS e
                    IRRF, rendimento da renda fixa e cotações são estimativas feitas com base nos dados que você informou e em
                    fontes públicas, que podem atrasar ou ter erros.
                </p>
                <p>
                    Eles servem para ajudar você a se organizar e <strong>não são recomendação de investimento</strong>, consultoria
                    financeira, contábil, tributária ou jurídica. Antes de decisões importantes, confira os valores com o seu banco,
                    a sua corretora ou um profissional.
                </p>
            </Section>

            <Section title="Sua conta">
                <List>
                    <li>Você precisa ter 18 anos ou mais para criar uma conta.</li>
                    <li>Use dados verdadeiros no cadastro e um e-mail que só você acessa.</li>
                    <li>
                        Guarde sua senha com cuidado. Se suspeitar de acesso indevido, troque a senha e encerre a sessão dos outros
                        aparelhos em Configurações.
                    </li>
                    <li>A conta é pessoal: não compartilhe o acesso com outras pessoas.</li>
                </List>
            </Section>

            <Section title="Uso permitido">
                <p>Ao usar o Capiconta, você não pode:</p>
                <List>
                    <li>tentar acessar contas ou dados de outras pessoas;</li>
                    <li>atacar, sobrecarregar ou tentar burlar a segurança do serviço;</li>
                    <li>usar robôs para fazer requisições em massa;</li>
                    <li>usar o app para atividades ilegais.</li>
                </List>
            </Section>

            <Section title="Seus dados são seus">
                <p>
                    O que você registra no app continua sendo seu. Usamos esses dados só para prestar o serviço, como explica a{' '}
                    <Link href="/privacidade" className={link}>
                        política de privacidade
                    </Link>
                    . Você pode corrigir ou apagar o que registrou a qualquer momento e{' '}
                    <Link href="/excluir-conta" className={link}>
                        excluir a conta
                    </Link>{' '}
                    quando quiser.
                </p>
            </Section>

            <Section title="Disponibilidade e mudanças">
                <p>
                    Trabalhamos para o app funcionar bem e sem interrupções, mas ele pode ficar fora do ar em manutenções ou
                    falhas dos provedores. Recursos podem ser melhorados, mudados ou retirados. Se um dia o serviço for encerrado,
                    avisaremos com antecedência razoável, para você poder pedir uma cópia dos seus dados.
                </p>
            </Section>

            <Section title="Responsabilidade">
                <p>
                    Como o Capiconta é uma ferramenta de organização baseada no que você registra, as decisões financeiras tomadas
                    a partir dele são suas. Nada nestes termos limita os direitos que você tem pelo Código de Defesa do Consumidor
                    ou por outra lei.
                </p>
            </Section>

            <Section title="Suspensão e encerramento">
                <p>
                    Você pode parar de usar e excluir a conta a qualquer momento. Podemos suspender ou encerrar uma conta que
                    descumpra estes termos, especialmente nos casos de uso proibido acima.
                </p>
            </Section>

            <Section title="Mudanças nos termos">
                <p>
                    Se estes termos mudarem, a data no topo é atualizada. Mudanças importantes são avisadas no app ou por e-mail
                    antes de valer. Continuar usando o app depois disso significa concordar com a nova versão.
                </p>
            </Section>

            <Section title="Lei e foro">
                <p>
                    Estes termos seguem as leis do Brasil. Qualquer disputa pode ser levada ao foro da cidade onde você mora.
                </p>
            </Section>
        </LegalPage>
    );
}