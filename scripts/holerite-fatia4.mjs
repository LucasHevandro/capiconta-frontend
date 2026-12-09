// Fatia 4 do holerite: lista de Contas fixas com o salário e o recebimento.
// Uso, na raiz do frontend:  node scripts/holerite-fatia4.mjs
import { readFileSync, writeFileSync } from 'node:fs';

function patch(file, edits) {
    const original = readFileSync(file, 'utf8');
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    let text = original.replace(/\r\n/g, '\n');
    for (const [from, to] of edits) {
        const count = text.split(from).length - 1;
        if (count !== 1) throw new Error(`${file}: trecho encontrado ${count} vezes (esperado 1):\n${from}`);
        text = text.replace(from, to);
    }
    writeFileSync(file, eol === '\n' ? text : text.replace(/\n/g, eol));
    console.log('ok', file);
}

patch("src/app/(app)/contas-fixas/recurrences-view.tsx", [
    [
        "\nimport { RecurrenceFormDialog } from './recurrence-form-dialog';\nimport { RecurrencePayDialog } from './recurrence-pay-dialog';\n\nconst MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];",
        "\nimport { RecurrenceFormDialog } from './recurrence-form-dialog';\nimport { RecurrencePayDialog } from './recurrence-pay-dialog';\nimport { PayslipReceiveDialog } from './payslip-receive-dialog';\n\nconst MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];"
    ],
    [
        "\n    function handleStatusClick(r: Recurrence) {\n        setActionError(null);\n        // Valor variável pede o valor real; pago abre os detalhes para desmarcar\n        if (r.occurrence.status === 'PAID' || r.variable) return setPayTarget(r);\n        pay.mutate(\n            { id: r.id, input: { month } },",
        "\n    function handleStatusClick(r: Recurrence) {\n        setActionError(null);\n        // Valor variável e holerite pedem os valores reais; pago abre os detalhes para desmarcar\n        if (r.occurrence.status === 'PAID' || r.variable || r.kind === 'PAYSLIP') return setPayTarget(r);\n        pay.mutate(\n            { id: r.id, input: { month } },"
    ],
    [
        "\n                    onClose={() => setForm(null)}\n                />\n            )}\n            {payTarget && (\n                <RecurrencePayDialog\n                    key={payTarget.id}\n                    recurrence={payTarget}\n                    month={month}\n                    onClose={() => setPayTarget(null)}\n                />\n            )}\n        </main>\n    );\n}\n\nfunction RecurrenceRow({\n    recurrence: r,",
        "\n                    onClose={() => setForm(null)}\n                />\n            )}\n            {payTarget &&\n                (payTarget.kind === 'PAYSLIP' ? (\n                    <PayslipReceiveDialog\n                        key={payTarget.id}\n                        recurrence={payTarget}\n                        month={month}\n                        onClose={() => setPayTarget(null)}\n                    />\n                ) : (\n                    <RecurrencePayDialog\n                        key={payTarget.id}\n                        recurrence={payTarget}\n                        month={month}\n                        onClose={() => setPayTarget(null)}\n                    />\n                ))}\n        </main>\n    );\n}\n\nfunction RecurrenceRow({\n    recurrence: r,"
    ],
    [
        "\n    const [, m, d] = dueDate.split('-');\n    const isIncome = r.type === 'INCOME';\n    const value = transaction ? transaction.amount : r.expectedAmount;\n\n    const statusLabel =\n        status === 'PAID'\n            ? isIncome ? 'Recebido' : 'Pago'",
        "\n    const [, m, d] = dueDate.split('-');\n    const isIncome = r.type === 'INCOME';\n    const isPayslip = r.kind === 'PAYSLIP';\n    const value = transaction ? transaction.amount : r.expectedAmount;\n    // Holerite: o bruto do mês recebido, ou o previsto pelos proventos\n    const gross = transaction?.payslip\n        ? transaction.payslip.gross\n        : r.items.filter((i) => i.kind === 'EARNING').reduce((sum, i) => sum + Number(i.suggested), 0);\n    const deductionCount = (transaction?.payslip?.lines ?? r.items).filter((i) => i.kind === 'DEDUCTION').length;\n\n    const statusLabel =\n        status === 'PAID'\n            ? isIncome ? 'Recebido' : 'Pago'"
    ],
    [
        "\n                ? `Vencida · ${isIncome ? 'receber' : 'pagar'}`\n                : isIncome ? 'Marcar recebido' : 'Marcar pago';\n\n    return (",
        "\n                ? `Vencida · ${isIncome ? 'receber' : 'pagar'}`\n                : isPayslip ? 'Receber' : isIncome ? 'Marcar recebido' : 'Marcar pago';\n\n    return ("
    ],
    [
        "\n            <button type=\"button\" onClick={onEdit} className=\"min-w-[10rem] flex-1 text-left hover:text-brand\">\n                <span className=\"block text-[15px]\">{r.description}</span>\n                <span className=\"flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted\">\n                    {r.category && (\n                        <>\n                            <span className=\"size-2 rounded-full\" style={{ background: r.category.color ?? '#9aa39f' }} aria-hidden />",
        "\n            <button type=\"button\" onClick={onEdit} className=\"min-w-[10rem] flex-1 text-left hover:text-brand\">\n                <span className=\"flex flex-wrap items-center gap-2 text-[15px]\">\n                    {r.description}\n                    {isPayslip && (\n                        <span className=\"rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand\">Holerite</span>\n                    )}\n                </span>\n                <span className=\"flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted\">\n                    {isPayslip && (\n                        <>\n                            Bruto {formatBRL(gross)}\n                            {deductionCount > 0 && ` · ${deductionCount} desconto${deductionCount > 1 ? 's' : ''}`}\n                            {' · '}\n                        </>\n                    )}\n                    {!isPayslip && r.category && (\n                        <>\n                            <span className=\"size-2 rounded-full\" style={{ background: r.category.color ?? '#9aa39f' }} aria-hidden />"
    ],
    [
        "\n                </span>\n            </button>\n\n            <span className={cn('font-medium whitespace-nowrap tabular-nums', isIncome && 'text-income')}>\n                {!transaction && r.variable && '≈ '}\n                {isIncome ? '+ ' : ''}\n                {formatBRL(value)}\n            </span>\n\n            <button\n                type=\"button\"",
        "\n                </span>\n            </button>\n\n            <span className=\"flex flex-col items-end leading-tight\">\n                <span className={cn('font-medium whitespace-nowrap tabular-nums', isIncome && 'text-income')}>\n                    {!transaction && r.variable && '≈ '}\n                    {isIncome ? '+ ' : ''}\n                    {formatBRL(value)}\n                </span>\n                {isPayslip && (\n                    <span className=\"text-xs text-muted\">{transaction ? 'líquido' : 'líquido esperado'}</span>\n                )}\n            </span>\n\n            <button\n                type=\"button\""
    ]
]);

patch("src/hooks/recurrences/use-recurrences.ts", [
    [
        "/** Pagar/desmarcar cria ou apaga lançamento: mexe em saldos e listas. */\nfunction useInvalidateRecurrences() {",
        "/**\n * Pagar/desmarcar cria ou apaga lançamento: mexe em saldos e listas.\n * No holerite com consignado, também registra ou desfaz a parcela da dívida.\n */\nfunction useInvalidateRecurrences() {"
    ],
    [
        "            queryClient.invalidateQueries({ queryKey: ['accounts'] }),\n        ]);",
        "            queryClient.invalidateQueries({ queryKey: ['accounts'] }),\n            queryClient.invalidateQueries({ queryKey: ['debts'] }),\n        ]);"
    ]
]);