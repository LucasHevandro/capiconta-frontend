'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { CapiIcon } from '@/components/brand/capi-logo';
import { useLogout, useMe } from '@/hooks/auth/use-auth';
import { cn } from '@/lib/utils';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { NAV_ITEMS, initials } from './nav-items';

export function Sidebar() {
    const pathname = usePathname();
    const { data: user } = useMe();
    const logout = useLogout();

    return (
        <nav
            aria-label="Menu principal"
            className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-6 bg-forest px-4 py-6 text-forest-text lg:flex"
        >
            <Link href="/inicio" className="flex items-center gap-2.5 px-2 text-white">
                <span className="grid size-9 place-items-center rounded-[10px] bg-forest-2">
                    <CapiIcon className="size-[26px]" />
                </span>
                <span className="font-display text-[21px] font-bold tracking-tight">
                    capiconta
                </span>
            </Link>

            <ul className="flex flex-col gap-0.5">
                {NAV_ITEMS.map(({ label, icon: Icon, href }) => {
                    const active = href !== null && pathname.startsWith(href);
                    const base =
                        'flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[15px]';

                    return (
                        <li key={label}>
                            {href ? (
                                <Link
                                    href={href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        base,
                                        active
                                            ? 'bg-lime font-semibold text-forest'
                                            : 'text-forest-link hover:bg-forest-2',
                                    )}
                                >
                                    <Icon className="size-5" aria-hidden />
                                    {label}
                                </Link>
                            ) : (
                                <span className={cn(base, 'cursor-default text-forest-faint')}>
                                    <Icon className="size-5" aria-hidden />
                                    {label}
                                    <span className="ml-auto rounded-full bg-forest-2 px-2 py-0.5 text-[11px]">
                                        em breve
                                    </span>
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>

            <ThemeSwitcher variant="sidebar" className="mt-auto mx-2" />

            <div className="flex items-center gap-2.5 border-t border-white/15 px-2 pt-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-3 text-sm font-semibold">
                    {initials(user?.name)}
                </span>
                <span className="flex min-w-0 flex-1 flex-col text-sm leading-tight">
                    <span className="truncate font-medium text-white">{user?.name}</span>
                    <span className="truncate text-[13px] text-forest-muted">{user?.email}</span>
                </span>
                <button
                    type="button"
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                    aria-label="Sair"
                    className="grid size-11 shrink-0 place-items-center rounded-[10px] text-forest-muted hover:bg-forest-2 hover:text-white"
                >
                    <LogOut className="size-5" aria-hidden />
                </button>
            </div>
        </nav>
    );
}