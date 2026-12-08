import Link from 'next/link';
import type { Metadata } from 'next';
import { CapiLogo } from '@/components/brand/capi-logo';
import { primaryButtonClass } from '@/lib/form-styles';

export const metadata: Metadata = { title: 'Página não encontrada | Capiconta' };

/** Endereço que não existe: em vez da página padrão do Next, um caminho de volta. */
export default function NotFound() {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-forest px-6 text-center text-white">
            <CapiLogo />
            <h1 className="font-display text-3xl font-semibold">Página não encontrada</h1>
            <p className="max-w-sm text-forest-ink">O endereço pode ter mudado ou estar digitado errado.</p>
            <Link href="/inicio" className={`${primaryButtonClass} grid place-items-center px-8`}>
                Ir para o início
            </Link>
        </main>
    );
}