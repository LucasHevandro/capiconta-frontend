import type { ReactNode } from 'react';
import { CapiLogo } from '@/components/brand/capi-logo';

/** Painel escuro com a marca à esquerda e o formulário à direita (empilha no celular). */
export function AuthShell({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-wrap">
            <section className="flex flex-[1_1_420px] flex-col justify-between gap-10 bg-forest p-7 text-white sm:p-12 lg:p-16">
                <CapiLogo />

                <div className="max-w-xl">
                    <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl">
                        Seu dinheiro, de boa.
                    </h1>
                    <p className="mt-4 text-[17px] leading-relaxed text-forest-ink">
                        Saiba quanto vai sobrar antes do mês acabar, acompanhe faturas e
                        parcelas e veja a data em que suas dívidas terminam.
                    </p>
                </div>

                <div
                    aria-hidden="true"
                    className="hidden max-w-md flex-col gap-3 rounded-2xl bg-forest-2 p-5 sm:flex"
                >
                    <div className="flex justify-between text-sm text-[#a9bdb3]">
                        <span>Saldo previsto</span>
                        <span>próximos 6 meses</span>
                    </div>
                    <svg viewBox="0 0 420 110" className="h-auto w-full">
                        <path
                            d="M0 20 L80 62 L160 84 L240 70 L320 78 L420 60 L420 110 L0 110 Z"
                            fill="#C7F36B"
                            opacity=".25"
                        />
                        <path
                            d="M0 20 L80 62 L160 84 L240 70 L320 78 L420 60"
                            fill="none"
                            stroke="#C7F36B"
                            strokeWidth="3"
                        />
                    </svg>
                </div>
            </section>

            <section className="grid flex-[1_1_420px] place-items-center bg-ground px-4 py-10">
                <div className="w-full max-w-[400px]">{children}</div>
            </section>
        </div>
    );
}