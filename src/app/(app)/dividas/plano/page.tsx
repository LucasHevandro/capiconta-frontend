import { redirect } from 'next/navigation';

/** O plano de quitação mudou para Simuladores › Dívidas; o endereço antigo continua valendo. */
export default function PlanoQuitacaoPage() {
    redirect('/simuladores?aba=dividas');
}