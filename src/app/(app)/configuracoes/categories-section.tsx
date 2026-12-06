'use client';

import { useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import {
    useCategories,
    useCreateCategory,
    useDeleteCategory,
    useUpdateCategory,
} from '@/hooks/categories/use-categories';
import { cn, getErrorMessage } from '@/lib/utils';
import { errorAlertClass, inputClass, labelClass, primaryButtonClass } from '@/lib/form-styles';
import type { Category, CategoryKind } from '@/core/domain/category/category.types';

const COLORS = [
    '#0F5C46', '#0F8F7A', '#1D5FD1', '#3B82F6',
    '#7C5CC4', '#C2417A', '#E0643A', '#B8461B',
    '#8A6A00', '#5B6762',
];

type Editing = { category: Category | null } | null;

export function CategoriesSection() {
    const [kind, setKind] = useState<CategoryKind>('EXPENSE');
    const categories = useCategories(kind, true);
    const [editing, setEditing] = useState<Editing>(null);

    const active = categories.data?.filter((c) => !c.archived) ?? [];
    const archived = categories.data?.filter((c) => c.archived) ?? [];

    return (
        <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="Tipo" className="flex rounded-xl bg-segment p-1">
                    {(['EXPENSE', 'INCOME'] as const).map((k) => (
                        <button
                            key={k}
                            type="button"
                            aria-pressed={kind === k}
                            onClick={() => setKind(k)}
                            className={cn(
                                'h-10 rounded-[9px] px-4 text-[15px]',
                                kind === k ? 'bg-surface font-semibold text-ink' : 'text-ink-soft hover:text-ink',
                            )}
                        >
                            {k === 'EXPENSE' ? 'Saídas' : 'Entradas'}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={() => setEditing({ category: null })}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-[18px] font-medium text-primary-ink hover:bg-primary-hover"
                >
                    <Plus className="size-5" aria-hidden />
                    Nova categoria
                </button>
            </div>

            {categories.isLoading && <p className="text-muted">Carregando…</p>}
            {categories.isError && (
                <p role="alert" className={errorAlertClass}>
                    {getErrorMessage(categories.error, 'Não foi possível carregar as categorias')}
                </p>
            )}

            {active.length > 0 && (
                <ul className="rounded-2xl border border-line bg-surface px-[18px] py-1.5">
                    {active.map((c) => (
                        <CategoryRow key={c.id} category={c} onEdit={() => setEditing({ category: c })} />
                    ))}
                </ul>
            )}

            {archived.length > 0 && (
                <details className="rounded-2xl border border-line bg-surface px-[18px] py-3">
                    <summary className="cursor-pointer text-[15px] font-medium text-muted">
                        Arquivadas ({archived.length})
                    </summary>
                    <ul className="mt-2">
                        {archived.map((c) => (
                            <CategoryRow key={c.id} category={c} onEdit={() => setEditing({ category: c })} />
                        ))}
                    </ul>
                </details>
            )}

            {editing && (
                <CategoryDialog
                    key={editing.category?.id ?? `new-${kind}`}
                    category={editing.category}
                    kind={kind}
                    onClose={() => setEditing(null)}
                />
            )}
        </section>
    );
}

function CategoryRow({ category, onEdit }: { category: Category; onEdit: () => void }) {
    return (
        <li className="border-t border-divider first:border-t-0">
            <button
                type="button"
                onClick={onEdit}
                className="flex min-h-12 w-full items-center gap-3 py-2.5 text-left hover:text-brand"
            >
                <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ background: category.color ?? '#9aa39f' }}
                    aria-hidden
                />
                <span className={cn('flex-1', category.archived && 'text-muted')}>{category.name}</span>
                <span className="text-[13px] whitespace-nowrap text-muted">
                    {category.transactionCount === 0
                        ? 'sem lançamentos'
                        : `${category.transactionCount} ${category.transactionCount === 1 ? 'lançamento' : 'lançamentos'}`}
                </span>
            </button>
        </li>
    );
}

function CategoryDialog({
    category,
    kind,
    onClose,
}: {
    category: Category | null;
    kind: CategoryKind;
    onClose: () => void;
}) {
    const isEdit = category !== null;
    const [name, setName] = useState(category?.name ?? '');
    const [color, setColor] = useState(category?.color ?? COLORS[0]);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const create = useCreateCategory();
    const update = useUpdateCategory();
    const remove = useDeleteCategory();
    const busy = create.isPending || update.isPending || remove.isPending;
    const mutationError = create.error ?? update.error ?? remove.error;
    const used = (category?.transactionCount ?? 0) > 0;

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!name.trim()) return setFormError('Informe o nome da categoria.');
        setFormError(null);

        if (isEdit) {
            update.mutate({ id: category.id, input: { name: name.trim(), color } }, { onSuccess: onClose });
        } else {
            create.mutate({ name: name.trim(), kind, color }, { onSuccess: onClose });
        }
    }

    const kindLabel = (category?.kind ?? kind) === 'INCOME' ? 'entrada' : 'saída';

    return (
        <Dialog open title={isEdit ? 'Editar categoria' : `Nova categoria de ${kindLabel}`} onClose={onClose}>
            <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={busy} className="flex flex-col gap-3.5">
                    <label className={labelClass}>
                        Nome
                        <input
                            data-autofocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={kind === 'INCOME' ? 'Ex.: Freela' : 'Ex.: Pet'}
                            maxLength={40}
                            className={inputClass}
                        />
                    </label>

                    <div className="flex flex-col gap-2 text-sm font-medium">
                        Cor
                        <div role="radiogroup" aria-label="Cor" className="flex flex-wrap gap-2">
                            {COLORS.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    role="radio"
                                    aria-checked={color === c}
                                    aria-label={c}
                                    onClick={() => setColor(c)}
                                    className={cn(
                                        'grid size-11 place-items-center rounded-full',
                                        color === c && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
                                    )}
                                    style={{ background: c }}
                                >
                                    {color === c && <Check className="size-5 text-white" aria-hidden />}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isEdit && (
                        <p className="text-sm text-muted">
                            Tipo: {kindLabel}. O tipo não muda depois de criada, para não alterar o sentido dos lançamentos antigos.
                        </p>
                    )}

                    {(formError || mutationError) && (
                        <p role="alert" className={errorAlertClass}>
                            {formError ?? getErrorMessage(mutationError, 'Não foi possível salvar')}
                        </p>
                    )}

                    <button type="submit" className={primaryButtonClass}>
                        {busy ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Criar categoria'}
                    </button>

                    {isEdit && (
                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    update.mutate(
                                        { id: category.id, input: { archived: !category.archived } },
                                        { onSuccess: onClose },
                                    )
                                }
                                className="h-11 rounded-xl border border-field font-medium hover:border-brand-strong"
                            >
                                {category.archived ? 'Reativar categoria' : 'Arquivar categoria'}
                            </button>

                            {used ? (
                                <p className="text-center text-[13px] text-muted">
                                    Usada em {category.transactionCount}{' '}
                                    {category.transactionCount === 1 ? 'lançamento' : 'lançamentos'}: arquive para esconder dos
                                    formulários sem perder o histórico.
                                </p>
                            ) : confirmDelete ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-bg p-3 text-sm text-danger-ink">
                                    <span className="flex-1">Excluir esta categoria?</span>
                                    <button type="button" onClick={() => setConfirmDelete(false)} className="h-10 rounded-lg px-3 hover:bg-surface/60">
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => remove.mutate(category.id, { onSuccess: onClose })}
                                        className="h-10 rounded-lg bg-expense px-3 font-semibold text-white"
                                    >
                                        Excluir
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(true)}
                                    className="h-11 rounded-xl font-medium text-expense hover:bg-danger-bg"
                                >
                                    Excluir categoria
                                </button>
                            )}
                        </div>
                    )}
                </fieldset>
            </form>
        </Dialog>
    );
}