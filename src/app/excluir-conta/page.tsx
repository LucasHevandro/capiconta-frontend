import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, List, Mail, Section } from '@/components/legal/legal-page';

export const metadata: Metadata = {
    title: 'Excluir conta | Capiconta',
    description: 'Como excluir sua conta do Capiconta e todos os dados dela, pelo app ou por e-mail.',
};

const link = 'font-semibold text-brand hover:underline';

export default function DeleteAccountPage() {
    return (
        <LegalPage
            title="Excluir sua conta"
            lead="Você pode excluir sua conta do Capiconta e todos os dados dela quando quiser, pelo próprio app ou por e-mail."
        >
            <Section title="Pelo app (na hora)">
                <ol className="flex list-decimal flex-col gap-2 pl-5 marker:font-semibold marker:text-muted">
                    <li>
                        <Link href="/login" className={link}>
                            Entre na sua conta
                        </Link>
                        .
                    </li>
                    <li>
                        Abra <strong>Configurações</strong> e toque em <strong>Minha conta</strong>.
                    </li>
                    <li>
                        No fim da página, em <strong>Excluir conta</strong>, toque em <strong>Excluir minha conta</strong>.
                    </li>
                    <li>
                        Confirme com a sua senha. Se você entra só com o Google, digite o seu e-mail para confirmar.
                    </li>
                </ol>
                <p>
                    Já está conectado?{' '}
                    <Link href="/configuracoes?aba=conta" className={link}>
                        Ir direto para Minha conta
                    </Link>
                    .
                </p>
            </Section>

            <Section title="Por e-mail (sem entrar no app)">
                <p>
                    Se você não consegue entrar, envie um e-mail para <Mail subject="Excluir minha conta" /> com o assunto
                    &quot;Excluir minha conta&quot;, <strong>a partir do e-mail cadastrado</strong>. Assim sabemos que o pedido é seu.
                </p>
                <p>Excluímos a conta em até 15 dias e respondemos confirmando.</p>
            </Section>

            <Section title="O que é apagado">
                <p>Tudo o que está na conta, de uma vez:</p>
                <List>
                    <li>nome, e-mail, senha e o vínculo com o Google;</li>
                    <li>contas, cartões, lançamentos e categorias;</li>
                    <li>contas fixas e holerite;</li>
                    <li>orçamentos, metas, dívidas e investimentos;</li>
                    <li>lembretes, aparelhos conectados e sessões.</li>
                </List>
                <p>
                    <strong>Não dá para desfazer.</strong> Depois de excluída, a conta não pode ser recuperada. Cópias de segurança
                    automáticas dos provedores, quando existem, são apagadas no ciclo normal delas. Registros técnicos de acesso
                    (como endereço IP) ficam pelo tempo que os provedores de hospedagem guardam.
                </p>
            </Section>

            <Section title="Quer apagar só uma parte?">
                <p>
                    Sem excluir a conta, você pode apagar lançamentos, contas, cartões, contas fixas, metas, dívidas e
                    investimentos um por um, no próprio app. Para outros pedidos sobre seus dados, veja{' '}
                    <Link href="/privacidade#direitos" className={link}>
                        seus direitos na política de privacidade
                    </Link>
                    .
                </p>
            </Section>
        </LegalPage>
    );
}