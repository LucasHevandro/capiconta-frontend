'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { CornerDownLeft, Mic, Square } from 'lucide-react';
import { formatBRL, todayISO } from '@/lib/format';
import { parseQuickEntry, type QuickDraft } from '@/lib/quick-entry';
import { cn } from '@/lib/utils';
import { inputClass } from '@/lib/form-styles';
import { isCardAccount, type Account } from '@/core/domain/account/account.types';
import type { Category } from '@/core/domain/category/category.types';
import type { TransactionSuggestion } from '@/core/domain/transaction/transaction.types';

/** O pedaço da Web Speech API que usamos (Chrome, Edge, Safari; o Firefox não tem). */
interface Recognition {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
    onerror: ((event: { error: string }) => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
}
type RecognitionCtor = new () => Recognition;

const noSubscribe = () => () => { };

function recognitionCtor(): RecognitionCtor | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Props {
    accounts: Account[];
    categories: Category[];
    shortcuts: TransactionSuggestion[];
    history: TransactionSuggestion[];
    onApply: (draft: QuickDraft) => void;
}

/**
 * Lançamento rápido: escrever ou falar a frase ("mercado 120 no nubank ontem") preenche o
 * formulário; os atalhos repetem o que a pessoa mais lança. Nada é salvo daqui: a pessoa confere
 * e salva no formulário.
 */
export function QuickEntry({ accounts, categories, shortcuts, history, onApply }: Props) {
    const [text, setText] = useState('');
    const [status, setStatus] = useState<string | null>(null);
    const [listening, setListening] = useState(false);
    // Só no navegador (no servidor não existe microfone): sem o recurso, o botão nem aparece
    const canListen = useSyncExternalStore(noSubscribe, () => recognitionCtor() !== null, () => false);
    const recognition = useRef<Recognition | null>(null);

    useEffect(() => () => recognition.current?.stop(), []);

    const usable = accounts.filter((a) => !a.archived);

    function apply(phrase: string) {
        const draft = parseQuickEntry(phrase, {
            today: todayISO(),
            accounts: usable.map((a) => ({ id: a.id, name: a.name, isCard: isCardAccount(a) })),
            categories: categories.filter((c) => !c.archived).map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
            history,
        });
        if (Object.keys(draft).length === 0) return;
        onApply(draft);
        const missing = [
            draft.amount === undefined && 'o valor',
            draft.type !== 'TRANSFER' && !draft.categoryId && 'a categoria',
            draft.type === 'TRANSFER' && !draft.destinationAccountId && 'o destino',
        ].filter(Boolean);
        setStatus(
            missing.length
                ? `Preenchido. Falta ${missing.join(' e ')}: complete e salve.`
                : 'Preenchido. Confira os campos e salve.',
        );
    }

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        apply(text);
    }

    function toggleListening() {
        if (listening) {
            recognition.current?.stop();
            return;
        }
        const Ctor = recognitionCtor();
        if (!Ctor) return;
        const r = new Ctor();
        r.lang = 'pt-BR';
        r.interimResults = true;
        r.continuous = false;
        let finalText = '';
        r.onresult = (event) => {
            const parts = Array.from(event.results);
            finalText = parts.map((p) => p[0].transcript).join(' ').trim();
            setText(finalText);
        };
        r.onerror = (event) => {
            setStatus(
                event.error === 'not-allowed' || event.error === 'service-not-allowed'
                    ? 'O navegador não liberou o microfone. Libere nas permissões do site ou escreva a frase.'
                    : event.error === 'no-speech'
                        ? 'Não ouvi nada. Toque no microfone e fale de novo.'
                        : 'Não deu para usar o microfone agora. Escreva a frase.',
            );
        };
        r.onend = () => {
            setListening(false);
            recognition.current = null;
            if (finalText) apply(finalText);
        };
        recognition.current = r;
        setStatus('Ouvindo… fale o lançamento, por exemplo "mercado 120 no nubank".');
        setListening(true);
        r.start();
    }

    function applyShortcut(s: TransactionSuggestion) {
        onApply({
            type: s.type,
            amount: Number(s.amount),
            description: s.description,
            date: todayISO(),
            accountId: s.accountId,
            ...(s.destinationAccountId && { destinationAccountId: s.destinationAccountId }),
            ...(s.categoryId && { categoryId: s.categoryId }),
        });
        setText('');
        setStatus(
            s.sameAmount
                ? `${s.description} preenchido. É só salvar.`
                : `${s.description} preenchido com o valor de costume. Ajuste se precisar e salve.`,
        );
    }

    const shown = shortcuts.filter(
        (s) => usable.some((a) => a.id === s.accountId) && (!s.destinationAccountId || usable.some((a) => a.id === s.destinationAccountId)),
    );

    return (
        <section aria-label="Lançamento rápido" className="mb-4 flex flex-col gap-2.5 rounded-2xl bg-segment p-3">
            <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
                <label htmlFor="quick-entry" className="text-sm font-medium">
                    Lançamento rápido
                </label>
                <div className="flex gap-2">
                    <input
                        id="quick-entry"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Ex.: mercado 120 no nubank ontem"
                        autoComplete="off"
                        enterKeyHint="done"
                        className={cn(inputClass, 'h-11 min-w-0 flex-1')}
                    />
                    {canListen && (
                        <button
                            type="button"
                            onClick={toggleListening}
                            aria-label={listening ? 'Parar de ouvir' : 'Falar o lançamento'}
                            aria-pressed={listening}
                            className={cn(
                                'inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] border',
                                listening
                                    ? 'animate-pulse border-expense bg-danger-bg text-expense'
                                    : 'border-field bg-surface hover:border-brand-strong',
                            )}
                        >
                            {listening ? <Square className="size-4" aria-hidden /> : <Mic className="size-5" aria-hidden />}
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={!text.trim()}
                        aria-label="Preencher o formulário"
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-forest text-lime disabled:opacity-40 dark:bg-lime dark:text-forest"
                    >
                        <CornerDownLeft className="size-5" aria-hidden />
                    </button>
                </div>
            </form>

            {shown.length > 0 && (
                <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] text-muted">Atalhos</span>
                    <div className="flex flex-wrap gap-1.5">
                        {shown.map((s) => (
                            <button
                                key={`${s.type}-${s.description}-${s.accountId}-${s.categoryId}`}
                                type="button"
                                onClick={() => applyShortcut(s)}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-field bg-surface px-3 text-[13px] font-medium hover:border-brand-strong"
                            >
                                <span
                                    aria-hidden
                                    className={cn(
                                        'size-2 rounded-full',
                                        s.type === 'INCOME' ? 'bg-income' : s.type === 'TRANSFER' ? 'bg-brand-strong' : 'bg-expense',
                                    )}
                                />
                                <span className="sr-only">{s.type === 'INCOME' ? 'Entrada:' : s.type === 'TRANSFER' ? 'Transferência:' : 'Saída:'}</span>
                                {s.description}
                                <span className="text-muted tabular-nums">{formatBRL(s.amount)}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {status && (
                <p role="status" className="text-[13px] text-muted">
                    {status}
                </p>
            )}
        </section>
    );
}