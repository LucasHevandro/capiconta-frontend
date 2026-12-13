import type { ReactNode } from 'react';
import Link from 'next/link';
import { CapiLogo } from '@/components/brand/capi-logo';

/**
 * Celular: faixa escura curta com a marca e o formulário numa "folha" clara que sobe por cima.
 * Tablet e computador: painel da marca à esquerda e formulário à direita.
 */
export function AuthShell({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-dvh flex-col bg-forest md:flex-row">
            <section className="flex flex-col gap-5 px-6 pt-[max(28px,env(safe-area-inset-top))] pb-11 text-white md:flex-1 md:justify-between md:gap-10 md:p-12 lg:p-16">
                {/* O logo volta para a página de apresentação */}
                <Link href="/" aria-label="Capiconta: página inicial" className="self-start rounded-lg">
                    <CapiLogo />
                </Link>

                <div className="max-w-xl">
                    <h1 className="font-display text-[28px] leading-[1.1] font-semibold tracking-tight md:text-5xl md:leading-[1.05]">
                        Seu dinheiro, de boa.
                    </h1>
                    <p className="mt-2 text-[15px] leading-relaxed text-forest-ink md:mt-4 md:text-[17px]">
                        <span className="md:hidden">Saiba quanto vai sobrar antes do mês acabar.</span>
                        <span className="hidden md:inline">
                            Saiba quanto vai sobrar antes do mês acabar, acompanhe faturas e parcelas e veja a data em
                            que suas dívidas terminam.
                        </span>
                    </p>
                </div>

                <div
                    aria-hidden="true"
                    className="hidden max-w-md flex-col gap-3 rounded-2xl bg-forest-2 p-5 md:flex"
                >
                    <div className="flex justify-between text-sm text-forest-muted">
                        <span>Saldo previsto</span>
                        <span>próximos 6 meses</span>
                    </div>
                    <svg viewBox="0 0 420 110" className="h-auto w-full">
                        <path
                            d="M0 20 L80 62 L160 84 L240 70 L320 78 L420 60 L420 110 L0 110 Z"
                            className="fill-lime"
                            opacity=".25"
                        />
                        <path
                            d="M0 20 L80 62 L160 84 L240 70 L320 78 L420 60"
                            fill="none"
                            className="stroke-lime"
                            strokeWidth="3"
                        />
                    </svg>
                </div>
            </section>

            <section className="-mt-6 flex flex-1 flex-col rounded-t-[28px] bg-ground px-5 pt-8 pb-[max(32px,env(safe-area-inset-bottom))] md:mt-0 md:justify-center md:rounded-none md:px-8 md:py-10">
                <div className="mx-auto w-full max-w-[400px]">{children}</div>
            </section>
        </div>
    );
}