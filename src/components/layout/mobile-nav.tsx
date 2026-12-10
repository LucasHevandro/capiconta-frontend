'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HandCoins, House, ListOrdered, LogOut, Menu, Plus } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { useLogout, useMe } from '@/hooks/auth/use-auth';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, initials } from './nav-items';

const TABS = [
    { label: 'Início', icon: House, href: '/inicio' },
    { label: 'Lançamentos', icon: ListOrdered, href: '/lancamentos' },
    { label: 'Dívidas', icon: HandCoins, href: '/dividas' },
] as const;

const TAB_HREFS: string[] = TABS.map((t) => t.href);

/** Tudo o que não cabe na barra fica no "Mais", na mesma ordem do menu do computador. */
const MORE_ITEMS = NAV_ITEMS.filter((item) => item.href && !TAB_HREFS.includes(item.href));

const tabClass = 'flex min-h-11 flex-col items-center justify-center gap-0.5 text-xs';

export function MobileNav() {
    const pathname = usePathname();
    const [moreOpen, setMoreOpen] = useState(false);
    const { data: user } = useMe();
    const logout = useLogout();

    const isActive = (href: string) => pathname.startsWith(href);
    const moreActive = MORE_ITEMS.some((item) => item.href && isActive(item.href));
    const [first, second, third] = TABS;

    const renderTab = ({ label, icon: Icon, href }: (typeof TABS)[number]) => {
        const active = isActive(href);
        return (
            <Link
                key={label}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(tabClass, active ? 'font-semibold text-brand' : 'text-ink-soft')}
            >
                <Icon className="size-[22px]" aria-hidden />
                {label}
            </Link>
        );
    };

    return (
        <>
            <nav
                aria-label="Menu"
                className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t border-line bg-surface pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden"
            >
                {renderTab(first)}
                {renderTab(second)}
                <Link
                    href="/lancamentos?novo=1"
                    aria-label="Novo lançamento"
                    className="-mt-7 grid size-14 place-self-center place-items-center rounded-full border-4 border-ground bg-lime text-forest shadow-sm"
                >
                    <Plus className="size-7" aria-hidden />
                </Link>
                {renderTab(third)}
                <button
                    type="button"
                    onClick={() => setMoreOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={moreOpen}
                    className={cn(tabClass, moreActive ? 'font-semibold text-brand' : 'text-ink-soft')}
                >
                    <Menu className="size-[22px]" aria-hidden />
                    Mais
                </button>
            </nav>

            <Dialog open={moreOpen} title="Menu" onClose={() => setMoreOpen(false)}>
                <ul className="grid grid-cols-3 gap-2.5">
                    {MORE_ITEMS.map(({ label, icon: Icon, href }) => {
                        if (!href) return null;
                        const active = isActive(href);
                        return (
                            <li key={label}>
                                <Link
                                    href={href}
                                    onClick={() => setMoreOpen(false)}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border px-2 text-center text-[13px] leading-tight',
                                        active
                                            ? 'border-forest bg-lime font-semibold text-forest'
                                            : 'border-line bg-ground text-ink',
                                    )}
                                >
                                    <Icon className="size-6" aria-hidden />
                                    {label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                <div className="mt-5 flex flex-col gap-2">
                    <span className="text-sm font-medium text-muted">Tema</span>
                    <ThemeSwitcher />
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                    {/* O nome abre Configurações › Minha conta */}
                    <Link
                        href="/configuracoes?aba=conta"
                        onClick={() => setMoreOpen(false)}
                        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl hover:bg-hover"
                    >
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest-2 text-sm font-semibold text-white">
                            {initials(user?.name)}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col leading-tight">
                            <span className="truncate font-medium">{user?.name}</span>
                            <span className="truncate text-[13px] text-muted">Minha conta</span>
                        </span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => logout.mutate()}
                        disabled={logout.isPending}
                        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-field px-3.5 font-medium text-ink hover:border-brand-strong disabled:opacity-50"
                    >
                        <LogOut className="size-[18px]" aria-hidden />
                        Sair
                    </button>
                </div>
            </Dialog>
        </>
    );
}