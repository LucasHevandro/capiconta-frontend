import type { Transaction, TransactionInput } from '@/core/domain/transaction/transaction.types';

type EditableField = Exclude<keyof TransactionInput, 'installments' | 'paidInstallments' | 'invoiceMonth'>;

/** Valor de cada campo do formulário no lançamento como está gravado. */
function originalValues(t: Transaction): Record<EditableField, unknown> {
    return {
        type: t.type,
        amount: Number(t.amount),
        description: t.description,
        date: t.date,
        paid: t.paid,
        notes: t.notes,
        accountId: t.account.id,
        destinationAccountId: t.destinationAccount?.id ?? null,
        categoryId: t.category?.id ?? null,
    };
}

function same(field: EditableField, a: unknown, b: unknown) {
    if (field === 'amount') return Math.abs(Number(a) - Number(b)) < 0.005;
    return (a ?? null) === (b ?? null);
}

/**
 * Só o que mudou em relação ao lançamento gravado, para o PATCH. Mandar o formulário
 * inteiro fazia a API achar que data, conta e tipo tinham mudado e recalcular a fatura:
 * corrigir só a descrição podia mover a compra para outra fatura (já paga, às vezes).
 *
 * alwaysSend: campos que vão mesmo iguais (ex.: aplicar descrição a todas as parcelas).
 */
export function changedFields(
    input: TransactionInput,
    original: Transaction,
    alwaysSend: EditableField[] = [],
): Partial<TransactionInput> {
    const before = originalValues(original);
    const changes: Partial<TransactionInput> = {};

    for (const field of Object.keys(before) as EditableField[]) {
        if (!(field in input)) continue;
        if (alwaysSend.includes(field) || !same(field, input[field], before[field])) {
            Object.assign(changes, { [field]: input[field] });
        }
    }
    return changes;
}