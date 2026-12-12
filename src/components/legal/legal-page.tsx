import type { ReactNode } from 'react';
import Link from 'next/link';
import { CapiIcon } from '@/components/brand/capi-logo';
import { LEGAL } from '@/lib/legal';

const PAGES = [
    { href: '/privacidade', label: 'Privacidade' },
    { href: '/termos', label: 'Termos de uso' },
    { href: '/excluir-conta', label: 'Excluir conta' },
];

/** Moldura das páginas públicas de texto: privacidade, termos e exclusão de conta. */
export function LegalPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
    return (
        <div className="min-h-dvh bg-ground text-ink">
            <header className="mx-auto flex max-w-[760px] items-center justify-between gap-4 px-5 py-5">
                <Link href="/" className="inline-flex items-center gap-2.5">
                    <span className="grid size-10 place-items-center rounded-xl bg-forest-2">
                        <CapiIcon className="size-7" />
                    </span>
                    <span className="font-display text-2xl font-bold tracking-tight">capiconta</span>
                </Link>
                <Link href="/login" className="min-h-11 content-center text-[15px] font-semibold text-brand hover:text-brand-strong">
                    Entrar
                </Link>
            </header>

            <main className="mx-auto max-w-[760px] px-5 pb-16">
                <h1 className="mt-6 font-display text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">{title}</h1>
                <p className="mt-3 text-[17px] text-muted">{lead}</p>
                <p className="mt-2 text-sm text-muted">Atualizado em {LEGAL.updatedAt}.</p>
                <div className="mt-8 text-[16px] leading-relaxed">{children}</div>
            </main>

            <footer className="border-t border-line">
                <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted">
                    <span>
                        <span className="font-display font-bold text-ink">capiconta</span> · © 2026
                    </span>
                    <nav aria-label="Páginas legais" className="flex flex-wrap gap-x-[18px] gap-y-1">
                        {PAGES.map((p) => (
                            <Link key={p.href} href={p.href} className="min-h-11 content-center text-brand hover:underline">
                                {p.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </footer>
        </div>
    );
}

export function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
    return (
        <section id={id} className="mt-9 scroll-mt-6 first:mt-0">
            <h2 className="font-display text-[22px] font-semibold">{title}</h2>
            <div className="mt-3 flex flex-col gap-3">{children}</div>
        </section>
    );
}

export function List({ children }: { children: ReactNode }) {
    return <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted">{children}</ul>;
}

export function Mail({ subject }: { subject?: string }) {
    const href = `mailto:${LEGAL.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
    return (
        <a href={href} className="font-semibold break-all text-brand hover:underline">
            {LEGAL.email}
        </a>
    );
}