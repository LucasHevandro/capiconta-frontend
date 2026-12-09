import { formatBRL } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Payslip, PayslipItemKind } from '@/core/domain/recurrence/recurrence.types';

/** Linhas de um holerite recebido (proventos ou descontos). */
export function PayslipLines({ kind, lines }: { kind: PayslipItemKind; lines: Payslip['lines'] }) {
    if (lines.length === 0) return null;
    return (
        <section className="flex flex-col gap-1">
            <h3 className="text-[15px] font-semibold">{kind === 'EARNING' ? 'Proventos' : 'Descontos'}</h3>
            <ul className="flex flex-col">
                {lines.map((line) => (
                    <li key={line.id} className="flex justify-between gap-3 border-t border-divider py-2 text-[15px] first:border-t-0">
                        <span>
                            {line.name}
                            {line.paysDebt && <span className="block text-[13px] text-muted">Parcela registrada na dívida</span>}
                        </span>
                        <span className="whitespace-nowrap tabular-nums">
                            {kind === 'DEDUCTION' ? '− ' : ''}
                            {formatBRL(line.amount)}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** Bruto, descontos e líquido, no cartão escuro. */
export function PayslipTotals({
    gross,
    deductions,
    net,
    note,
}: {
    gross: number | string;
    deductions: number | string;
    net: number | string;
    note?: string;
}) {
    return (
        <div className="flex flex-col gap-1.5 rounded-2xl bg-forest p-4 text-sm text-forest-ink">
            <div className="flex justify-between gap-3">
                <span>Bruto</span>
                <span className="tabular-nums">{formatBRL(gross)}</span>
            </div>
            <div className="flex justify-between gap-3">
                <span>Descontos</span>
                <span className="tabular-nums">− {formatBRL(deductions)}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-forest-3 pt-2">
                <span className="text-forest-muted">Líquido</span>
                <span
                    className={cn(
                        'font-display text-2xl font-semibold tabular-nums',
                        Number(net) > 0 ? 'text-lime' : 'text-forest-negative',
                    )}
                >
                    {formatBRL(net)}
                </span>
            </div>
            {note && <p className="text-xs text-forest-muted">{note}</p>}
        </div>
    );
}

/** O holerite inteiro de um lançamento: proventos, descontos e totais. */
export function PayslipBreakdown({ payslip }: { payslip: Payslip }) {
    return (
        <div className="flex flex-col gap-3">
            {(['EARNING', 'DEDUCTION'] as const).map((kind) => (
                <PayslipLines key={kind} kind={kind} lines={payslip.lines.filter((l) => l.kind === kind)} />
            ))}
            <PayslipTotals gross={payslip.gross} deductions={payslip.deductions} net={payslip.net} />
        </div>
    );
}