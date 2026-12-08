'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
}

/** Mouse ou caneta: o teclado não ocupa a tela ao focar um campo. */
const hasFinePointer = () => window.matchMedia('(pointer: fine)').matches;

/**
 * Janela modal: centralizada no computador, sobe de baixo no celular. Fecha com Esc ou
 * clicando fora.
 *
 * Usa o <dialog> nativo com showModal(): o navegador deixa o resto da página inerte, então
 * o Tab não escapa para trás do modal e o leitor de tela só lê o modal. Com dois abertos,
 * o Esc fecha só o de cima.
 */
export function Dialog({ open, title, onClose, children }: DialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    // Id único: com dois diálogos abertos, cada um anuncia o próprio título
    const titleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!open || !dialog) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        if (!dialog.open) dialog.showModal();

        // No computador, direto no primeiro campo. No celular, no próprio painel: focar um
        // campo abriria o teclado e cobriria metade do formulário antes de a pessoa vê-lo.
        const field = panelRef.current?.querySelector<HTMLElement>('[data-autofocus], input, select, textarea');
        if (field && hasFinePointer()) field.focus();
        else panelRef.current?.focus();

        return () => {
            if (dialog.open) dialog.close();
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus();
        };
    }, [open]);

    if (!open) return null;

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            // Esc: o navegador fecharia sozinho; quem decide é o onClose (o estado fica no React)
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            className="m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-ink backdrop:bg-black/40"
        >
            <div
                className="flex h-full items-end justify-center sm:items-center sm:p-6"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) onClose();
                }}
            >
                <div
                    ref={panelRef}
                    tabIndex={-1}
                    className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-5 pb-[max(20px,env(safe-area-inset-bottom))] outline-none sm:max-w-[480px] sm:rounded-2xl"
                >
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <h2 id={titleId} className="font-display text-[22px] font-semibold">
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
        </dialog>
    );
}