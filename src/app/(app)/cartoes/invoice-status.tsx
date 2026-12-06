import { cn } from '@/lib/utils';
import { INVOICE_STATUS_LABEL, type InvoiceStatus } from '@/core/domain/card/card.types';

const STATUS_CLASS: Record<InvoiceStatus, string> = {
    OPEN: 'bg-info-bg text-info-ink',
    CLOSED: 'bg-warn-bg text-warn-ink',
    PARTIAL: 'bg-warn-bg text-warn-ink',
    PAID: 'bg-success-bg text-brand',
    OVERDUE: 'bg-danger-bg text-danger-ink',
};

export function InvoiceStatusBadge({ status, className }: { status: InvoiceStatus; className?: string }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-[3px] text-[13px] font-medium whitespace-nowrap',
                STATUS_CLASS[status],
                className,
            )}
        >
            {INVOICE_STATUS_LABEL[status]}
        </span>
    );
}

/** Cor de identificação do cartão (padrão: verde da marca) */
export const cardColor = (color: string | null) => color ?? '#0f5c46';