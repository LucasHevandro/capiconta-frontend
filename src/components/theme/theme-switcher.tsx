'use client';

import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import type { ThemePreference } from '@/lib/theme';

const OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
    { value: 'system', label: 'Sistema', icon: Monitor },
    { value: 'light', label: 'Claro', icon: Sun },
    { value: 'dark', label: 'Escuro', icon: Moon },
];

/**
 * Seletor de tema.
 * - "default": botões com ícone e nome (Configurações e menu do celular)
 * - "sidebar": versão compacta para o menu lateral verde
 */
export function ThemeSwitcher({ variant = 'default', className }: { variant?: 'default' | 'sidebar'; className?: string }) {
    const { preference, setPreference } = useTheme();
    const sidebar = variant === 'sidebar';

    return (
        <div
            role="radiogroup"
            aria-label="Tema"
            className={cn('grid grid-cols-3 rounded-xl p-1', sidebar ? 'bg-forest-2' : 'bg-segment', className)}
        >
            {OPTIONS.map(({ value, label, icon: Icon }) => {
                const active = preference === value;
                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={sidebar ? label : undefined}
                        title={sidebar ? label : undefined}
                        onClick={() => setPreference(value)}
                        className={cn(
                            'flex items-center justify-center gap-1.5 rounded-[9px] text-sm',
                            sidebar ? 'h-9' : 'h-10',
                            sidebar
                                ? active
                                    ? 'bg-forest-3 text-white'
                                    : 'text-forest-muted hover:text-white'
                                : active
                                    ? 'bg-surface font-semibold text-ink shadow-sm'
                                    : 'text-ink-soft hover:text-ink',
                        )}
                    >
                        <Icon className="size-4" aria-hidden />
                        {!sidebar && label}
                    </button>
                );
            })}
        </div>
    );
}

/** Versão de um botão só (menu lateral recolhido): cada clique passa para o próximo tema. */
export function ThemeCycleButton({ className }: { className?: string }) {
    const { preference, setPreference } = useTheme();
    const index = OPTIONS.findIndex((o) => o.value === preference);
    const current = OPTIONS[index];
    const next = OPTIONS[(index + 1) % OPTIONS.length];
    const Icon = current.icon;

    return (
        <button
            type="button"
            onClick={() => setPreference(next.value)}
            aria-label={`Tema: ${current.label}. Mudar para ${next.label}`}
            title={`Tema: ${current.label} (clique para ${next.label})`}
            className={cn(
                'size-9 place-items-center rounded-[10px] bg-forest-2 text-forest-muted hover:text-white',
                className,
            )}
        >
            <Icon className="size-4" aria-hidden />
        </button>
    );
}