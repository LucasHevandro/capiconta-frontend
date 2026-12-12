'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Share, X } from 'lucide-react';
import { CapiIcon } from '@/components/brand/capi-logo';

interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'cc-install-dismissed';
const DISMISS_DAYS = 30;

/** iPhone e iPad (o iPad novo se apresenta como Mac, mas tem toque). */
function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** No iOS, só o Safari adiciona à tela de início (Chrome e Firefox do iPhone não). */
function isSafari() {
    const ua = navigator.userAgent.toLowerCase();
    return ua.includes('safari') && !ua.includes('crios') && !ua.includes('fxios') && !ua.includes('edgios');
}

function isStandalone() {
    return (
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true
    );
}

function isRecentlyDismissed() {
    try {
        const raw = localStorage.getItem(DISMISS_KEY);
        if (!raw) return false;
        const { at } = JSON.parse(raw) as { at: number };
        return (Date.now() - at) / 86_400_000 < DISMISS_DAYS;
    } catch {
        return false;
    }
}

const noSubscribe = () => () => { };

/**
 * Convite para instalar o app. Chrome, Edge e Samsung Internet avisam quando dá para instalar
 * (beforeinstallprompt) e o botão abre a janela de instalação do navegador. O Safari do iPhone
 * não tem esse aviso: lá o convite ensina a usar "Adicionar à Tela de Início".
 * Não aparece no app instalado, e some por 30 dias quando a pessoa dispensa.
 */
export function InstallAppPrompt() {
    const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [hidden, setHidden] = useState(false);
    // Lido só no cliente; no servidor fica false para não piscar na hidratação
    const iosTip = useSyncExternalStore(
        noSubscribe,
        () => isIOS() && isSafari() && !isStandalone() && !isRecentlyDismissed(),
        () => false,
    );

    useEffect(() => {
        if (isStandalone() || isRecentlyDismissed()) return;

        function handleBeforeInstall(event: Event) {
            event.preventDefault(); // sem a barrinha do Chrome: o convite é este
            setPrompt(event as BeforeInstallPromptEvent);
        }
        function handleInstalled() {
            setPrompt(null);
            setHidden(true);
        }

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);
        window.addEventListener('appinstalled', handleInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
            window.removeEventListener('appinstalled', handleInstalled);
        };
    }, []);

    function dismiss() {
        try {
            localStorage.setItem(DISMISS_KEY, JSON.stringify({ at: Date.now() }));
        } catch {
            /* sem armazenamento: só esconde agora */
        }
        setHidden(true);
        setPrompt(null);
    }

    async function install() {
        if (!prompt) return;
        await prompt.prompt();
        const choice = await prompt.userChoice;
        // Aceitou: o appinstalled esconde. Recusou na janela do navegador: conta como dispensado
        if (choice.outcome === 'dismissed') dismiss();
        setPrompt(null);
    }

    if (hidden || (!prompt && !iosTip)) return null;

    return (
        <aside
            aria-label="Instalar o app"
            className="fixed inset-x-4 bottom-[calc(max(8px,env(safe-area-inset-bottom))+5.75rem)] z-30 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-96"
        >
            <div className="relative rounded-2xl border border-line bg-surface p-4 shadow-lg">
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Dispensar"
                    className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-xl text-muted hover:bg-segment hover:text-ink"
                >
                    <X className="size-4" aria-hidden />
                </button>

                <div className="flex items-start gap-3 pr-9">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-forest-2">
                        <CapiIcon className="size-8" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold">Instale o Capiconta</p>
                        {iosTip ? (
                            <p className="mt-1 text-[13px] text-muted">
                                Toque em <Share className="inline size-4 align-text-bottom" aria-label="Compartilhar" /> na
                                barra do Safari e depois em <strong className="text-ink">Adicionar à Tela de Início</strong>.
                                Assim os lembretes também chegam no iPhone.
                            </p>
                        ) : (
                            <p className="mt-1 text-[13px] text-muted">
                                Abra direto da tela inicial, em tela cheia, como um app.
                            </p>
                        )}
                    </div>
                </div>

                {!iosTip && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={dismiss}
                            className="h-11 rounded-xl border border-field bg-surface text-sm font-semibold hover:border-brand-strong"
                        >
                            Agora não
                        </button>
                        <button
                            type="button"
                            onClick={install}
                            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-ink hover:bg-primary-hover"
                        >
                            <Download className="size-4" aria-hidden />
                            Instalar
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
}