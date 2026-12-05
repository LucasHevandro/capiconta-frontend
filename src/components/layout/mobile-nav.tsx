'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HandCoins, House, ListOrdered, Plus, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
    { label: 'Início', icon: House, href: '/inicio' },
    { label: 'Lançamentos', icon: ListOrdered, href: '/lancamentos' },
    { label: 'Dívidas', icon: HandCoins, href: null },
    { label: 'Ajustes', icon: Settings, href: '/configuracoes' },
] as const;

export function MobileNav() {
    const pathname = usePathname();
    const [first, second, third, fourth] = ITEMS;

    const renderItem = ({ label, icon: Icon, href }: (typeof ITEMS)[number]) => {
        const active = href !== null && pathname.startsWith(href);
        const className = cn(
            'flex min-h-11 flex-col items-center justify-center gap-0.5 text-xs',
            active ? 'font-semibold text-brand' : 'text-[#4a5651]',
            !href && 'opacity-40',
        );
        return href ? (
            <Link key={label} href={href} className={className} aria-current={active ? 'page' : undefined}>
                <Icon className="size-[22px]" aria-hidden />
                {label}
            </Link>
        ) : (
            <span key={label} className={className} aria-disabled="true">
                <Icon className="size-[22px]" aria-hidden />
                {label}
            </span>
        );
    };

    return (
        <nav
            aria-label="Menu"
            className="fixed inset-x-0 bottom-0 z-20 grid h-[76px] grid-cols-5 items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
            {renderItem(first)}
            {renderItem(second)}
            <Link
                href="/lancamentos?novo=1"
                aria-label="Novo lançamento"
                className="-mt-7 grid size-14 place-self-center place-items-center rounded-full border-4 border-ground bg-lime text-forest"
            >
                <Plus className="size-7" aria-hidden />
            </Link>
            {renderItem(third)}
            {renderItem(fourth)}
        </nav>
    );
}