import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, List, Mail, Section } from '@/components/legal/legal-page';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
    title: 'Política de privacidade | Capiconta',
    description: 'Quais dados o Capiconta guarda, para quê, com quem compartilha e como você pede acesso ou exclusão.',
};

const link = 'font-semibold text-brand hover:underline';

export default function PrivacyPage() {
    return (
        <LegalPage
            title="Política de privacidade"
            lead="O que o Capiconta guarda sobre você, para que usa e como você controla esses dados. Escrita em linguagem simples, seguindo a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018)."
        >
            <Section title="Quem cuida dos seus dados">
                <p>
                    O Capiconta é mantido por <strong>{LEGAL.controller}</strong>, pessoa física, que é o controlador dos dados
                    pessoais tratados no app ({LEGAL.site}). Para qualquer assunto de privacidade, escreva para{' '}
                    <Mail subject="Privacidade" />.
                </p>
            </Section>

            <Section title="Que dados guardamos">
                <List>
                    <li>
                        <strong>Dados da conta:</strong> nome, e-mail e senha. A senha é guardada só como código embaralhado (hash),
                        nunca como texto. Se você entra com o Google, recebemos do Google seu nome, e-mail, foto do perfil e um
                        identificador da conta Google.
                    </li>
                    <li>
                        <strong>Dados que você digita no app:</strong> contas e cartões (nome, saldo, limite), lançamentos,
                        categorias, contas fixas, holerite, orçamentos, metas, dívidas e investimentos. São informações sobre a sua
                        vida financeira, e você decide o que registrar. O Capiconta não se conecta ao seu banco e não pede senha de
                        banco nem número de cartão.
                    </li>
                    <li>
                        <strong>Dados para manter você conectado:</strong> códigos de sessão do aparelho, um cookie que indica que
                        você está conectado e a preferência de tema (claro ou escuro), guardados no seu navegador.
                    </li>
                    <li>
                        <strong>Lembretes:</strong> se você ativar as notificações, guardamos o endereço de entrega que o navegador
                        do aparelho cria para recebê-las.
                    </li>
                    <li>
                        <strong>Registros técnicos:</strong> os provedores de hospedagem registram dados de acesso, como endereço IP,
                        data e hora, usados para segurança e para corrigir erros.
                    </li>
                </List>
                <p>
                    Para saber quantas pessoas usam o app e quais telas são mais abertas, usamos o Vercel Web Analytics, que conta
                    visitas sem cookies e sem identificar você: recebe o endereço da página (sem os códigos que vão nos links de
                    e-mail), o site de onde você veio, o tipo de aparelho e navegador e o país aproximado, e mostra só números somados. Não usamos cookies de
                    publicidade, não seguimos você em outros sites e não montamos perfil de você para anúncios.
                </p>
                <p>
                    <strong>Lançamento por voz:</strong> quando você usa o microfone no lançamento rápido, quem transforma a fala em
                    texto é o seu navegador. No Chrome, por exemplo, o áudio é processado pelo Google. O Capiconta recebe só o texto
                    e não guarda áudio.
                </p>
            </Section>

            <Section title="Para que usamos">
                <List>
                    <li>Mostrar suas contas, saldos, previsões, simulações e relatórios, que é o próprio serviço.</li>
                    <li>Enviar e-mails da conta: confirmação de e-mail, redefinição de senha e avisos sobre a conta.</li>
                    <li>Enviar os lembretes que você ativar, por e-mail ou notificação no aparelho.</li>
                    <li>Proteger a conta e o serviço contra acessos indevidos e abuso, e corrigir falhas.</li>
                </List>
                <p>
                    As bases legais da LGPD são a execução do contrato com você (para prestar o serviço que você pediu, art. 7º, V),
                    o legítimo interesse (para segurança e prevenção de fraude, art. 7º, IX) e o seu consentimento (para as
                    notificações no aparelho, que você pode desligar a qualquer momento, art. 7º, I).
                </p>
            </Section>

            <Section title="Com quem compartilhamos">
                <p>Não vendemos nem alugamos seus dados. Eles passam só pelos serviços necessários para o app funcionar:</p>
                <List>
                    <li>
                        <strong>Vercel</strong> (hospeda o site e conta as visitas) e <strong>Railway</strong> (hospeda o servidor
                        e o banco de dados).
                    </li>
                    <li>
                        <strong>Resend</strong>, que envia os e-mails do app, e <strong>Zoho</strong>, que recebe as mensagens
                        enviadas para o nosso e-mail de contato.
                    </li>
                    <li>
                        <strong>Sentry</strong>, que registra os erros inesperados do app para podermos corrigi-los. Ele recebe
                        a tela e o tipo de navegador em que o erro aconteceu, sem seu nome, e-mail, IP ou valores.
                    </li>
                    <li>
                        <strong>Google</strong>, se você escolher entrar com o Google.
                    </li>
                    <li>
                        Os serviços de notificação do seu navegador (do Google, da Apple ou da Mozilla, conforme o aparelho), que
                        entregam os lembretes.
                    </li>
                </List>
                <p>
                    Para as cotações de ações, fundos imobiliários e cripto, consultamos a BRAPI e a CoinGecko, e para os índices
                    (como o CDI) o Banco Central. Esses serviços recebem só os códigos dos ativos, como ITSA4 ou bitcoin, e nenhum
                    dado seu.
                </p>
                <p>
                    Também podemos fornecer dados quando uma lei ou uma ordem de autoridade competente exigir.
                </p>
            </Section>

            <Section title="Dados fora do Brasil">
                <p>
                    Alguns desses provedores guardam ou processam dados em servidores fora do Brasil, principalmente nos Estados
                    Unidos. Escolhemos provedores que adotam medidas de segurança reconhecidas, e essa transferência é feita para
                    executar o serviço que você pediu, como prevê o art. 33 da LGPD.
                </p>
            </Section>

            <Section title="Por quanto tempo">
                <p>
                    Guardamos seus dados enquanto sua conta existir. Quando você exclui a conta, apagamos na hora todos os dados dela
                    do nosso banco de dados. Cópias de segurança automáticas dos provedores, quando existem, são apagadas no ciclo
                    normal delas. Registros técnicos de acesso ficam pelo tempo que os provedores de hospedagem guardam.
                </p>
            </Section>

            <Section id="direitos" title="Seus direitos">
                <p>Pela LGPD (art. 18), você pode pedir a qualquer momento:</p>
                <List>
                    <li>confirmação de que tratamos seus dados e acesso a eles;</li>
                    <li>correção de dados incompletos ou errados (quase tudo você corrige no próprio app);</li>
                    <li>exclusão dos dados e da conta;</li>
                    <li>portabilidade, recebendo seus dados num formato que dê para levar a outro serviço;</li>
                    <li>informação sobre com quem compartilhamos;</li>
                    <li>revogação do consentimento, como desligar as notificações.</li>
                </List>
                <p>
                    Para isso, escreva para <Mail subject="Meus dados no Capiconta" /> a partir do e-mail da sua conta. Respondemos em
                    até 15 dias. Para excluir a conta, veja{' '}
                    <Link href="/excluir-conta" className={link}>
                        como excluir sua conta
                    </Link>
                    . Se achar que seus direitos não foram respeitados, você também pode reclamar à Autoridade Nacional de Proteção
                    de Dados (ANPD).
                </p>
            </Section>

            <Section title="Segurança">
                <p>
                    O tráfego entre o app e o servidor é criptografado (HTTPS), as senhas são guardadas com hash, as sessões vencem
                    sozinhas e você pode encerrar a sessão dos outros aparelhos em Configurações. Nenhum sistema é totalmente
                    imune a falhas; se acontecer um incidente que traga risco para você, avisamos você e a ANPD.
                </p>
            </Section>

            <Section title="Idade">
                <p>O Capiconta é feito para maiores de 18 anos.</p>
            </Section>

            <Section title="Mudanças nesta política">
                <p>
                    Se esta política mudar, a data no topo é atualizada. Se a mudança for importante, avisamos no app ou por e-mail
                    antes de ela valer.
                </p>
            </Section>
        </LegalPage>
    );
}