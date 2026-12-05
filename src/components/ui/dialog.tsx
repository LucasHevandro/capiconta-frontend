'use client';

import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
}

/** Janela modal: centralizada no computador, sobe de baixo no celular. Fecha com Esc ou clicando fora. */
export function Dialog({ open, title, onClose, children }: DialogProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    // Sempre chama o onClose mais recente sem precisar refazer o efeito
    const closeOnEscape = useEffectEvent(() => onClose());

    useEffect(() => {
        if (!open) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        panelRef.current
            ?.querySelector<HTMLElement>('[data-autofocus], input, select, textarea')
            ?.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeOnEscape();
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus();
        };
    }, [open]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="dialog-title"
                className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:max-w-[480px] sm:rounded-2xl"
            >
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 id="dialog-title" className="font-display text-[22px] font-semibold">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar"
                        className="grid size-11 place-items-center rounded-[10px] text-muted hover:bg-ground hover:text-ink"
                    >
                        <X className="size-5" aria-hidden />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}