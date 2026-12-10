'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { CapiIcon } from '@/components/brand/capi-logo';
import { useLogout, useMe } from '@/hooks/auth/use-auth';
import { useSidebarCollapsed } from '@/hooks/use-sidebar';
import { cn } from '@/lib/utils';
import { ThemeCycleButton, ThemeSwitcher } from '@/components/theme/theme-switcher';
import { NAV_ITEMS, initials } from './nav-items';

/** Nome que aparece ao passar o mouse quando o menu está recolhido. */
function CollapsedTooltip({ label }: { label: string }) {
    return (
        <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 hidden -translate-y-1/2 rounded-lg bg-ink px-2.5 py-1 text-sm font-medium whitespace-nowrap text-ground shadow-md collapsed:group-hover:block collapsed:group-focus-visible:block"
        >
            {label}
        </span>
    );
}

export function Sidebar() {
    const pathname = usePathname();
    const { data: user } = useMe();
    const logout = useLogout();
    const { collapsed, toggle } = useSidebarCollapsed();

    // Atalho: Ctrl+B (ou ⌘+B no Mac) recolhe e abre o menu
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
                event.preventDefault();
                toggle();
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [toggle]);

    const toggleLabel = collapsed ? 'Abrir menu' : 'Recolher menu';

    return (
        <nav
            aria-label="Menu principal"
            className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-6 bg-forest px-4 py-6 text-forest-text transition-[width,padding] duration-200 lg:flex collapsed:w-[76px] collapsed:px-3"
        >
            <div className="flex items-center justify-between gap-2 collapsed:flex-col collapsed:gap-3">
                <Link href="/inicio" aria-label="Capiconta" className="flex min-w-0 items-center gap-2.5 px-2 text-white collapsed:px-0">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-forest-2">
                        <CapiIcon className="size-[26px]" />
                    </span>
                    <span className="font-display text-[21px] font-bold tracking-tight collapsed:hidden">capiconta</span>
                </Link>
                <button
                    type="button"
                    onClick={toggle}
                    aria-label={toggleLabel}
                    aria-expanded={!collapsed}
                    title={`${toggleLabel} (Ctrl+B)`}
                    className="grid size-9 shrink-0 place-items-center rounded-[10px] text-forest-muted hover:bg-forest-2 hover:text-white"
                >
                    {collapsed ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
                </button>
            </div>

            <ul className="flex flex-col gap-0.5">
                {NAV_ITEMS.map(({ label, icon: Icon, href }) => {
                    const active = href !== null && pathname.startsWith(href);
                    const base =
                        'group relative flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[15px] collapsed:justify-center collapsed:px-0';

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
                                    <Icon className="size-5 shrink-0" aria-hidden />
                                    <span className="truncate collapsed:sr-only">{label}</span>
                                    <CollapsedTooltip label={label} />
                                </Link>
                            ) : (
                                <span className={cn(base, 'cursor-default text-forest-faint')}>
                                    <Icon className="size-5 shrink-0" aria-hidden />
                                    <span className="truncate collapsed:sr-only">{label}</span>
                                    <span className="ml-auto rounded-full bg-forest-2 px-2 py-0.5 text-[11px] collapsed:hidden">
                                        em breve
                                    </span>
                                    <CollapsedTooltip label={`${label} (em breve)`} />
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>

            <div className="mt-auto">
                <ThemeSwitcher variant="sidebar" className="mx-2 collapsed:hidden" />
                <ThemeCycleButton className="mx-auto hidden collapsed:grid" />
            </div>

            <div className="flex items-center gap-2.5 border-t border-white/15 px-2 pt-4 collapsed:flex-col collapsed:px-0">
                {/* O nome abre Configurações › Minha conta */}
                <Link
                    href="/configuracoes?aba=conta"
                    title={user ? `${user.name} · ${user.email} · Minha conta` : 'Minha conta'}
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] p-1 hover:bg-forest-2 collapsed:flex-none collapsed:p-0"
                >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-3 text-sm font-semibold">
                        {initials(user?.name)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col text-sm leading-tight collapsed:hidden">
                        <span className="truncate font-medium text-white">{user?.name}</span>
                        <span className="truncate text-[13px] text-forest-muted">{user?.email}</span>
                    </span>
                </Link>
                <button
                    type="button"
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                    aria-label="Sair"
                    title="Sair"
                    className="grid size-11 shrink-0 place-items-center rounded-[10px] text-forest-muted hover:bg-forest-2 hover:text-white"
                >
                    <LogOut className="size-5" aria-hidden />
                </button>
            </div>
        </nav>
    );
}