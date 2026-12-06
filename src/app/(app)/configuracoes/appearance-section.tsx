'use client';

import { ThemeSwitcher } from '@/components/theme/theme-switcher';

export function AppearanceSection() {
    return (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
            <div>
                <h2 className="font-display text-xl font-semibold">Tema</h2>
                <p className="text-sm text-muted">
                    Em “Sistema”, o app acompanha o modo claro ou escuro do celular ou do computador. A escolha fica salva
                    neste aparelho.
                </p>
            </div>
            <ThemeSwitcher className="max-w-sm" />
        </section>
    );
}