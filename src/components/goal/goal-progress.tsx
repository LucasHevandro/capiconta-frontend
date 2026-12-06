import { cn } from '@/lib/utils';
import { formatBRL, monthShort } from '@/lib/format';
import type { Goal } from '@/core/domain/goal/goal.types';

/** Cor de identificação da meta (padrão: verde da marca) */
export const goalColor = (color: string | null) => color ?? '#0f5c46';

export function GoalProgressBar({ goal, className }: { goal: Goal; className?: string }) {
    const pct = Math.min(100, Math.max(0, goal.percent));
    return (
        <span className={cn('block h-2.5 overflow-hidden rounded-full bg-divider', className)} aria-hidden>
            <span className="block h-full rounded-full dark:ring-1 dark:ring-white/25 dark:ring-inset" style={{ width: `${pct}%`, background: goalColor(goal.color) }} />
        </span>
    );
}

/** Uma linha que resume onde a meta está: alcançada, no ritmo, abaixo do ritmo ou sem previsão. */
export function goalStatusLine(goal: Goal): { text: string; tone: 'good' | 'warn' | 'muted' } {
    if (goal.status === 'COMPLETED') return { text: 'Concluída', tone: 'good' };
    if (goal.reached) return { text: 'Você chegou lá!', tone: 'good' };
    if (goal.projectedMonth === null) {
        return { text: 'Guarde algum valor para ver a previsão', tone: 'muted' };
    }
    if (goal.onTrack === false && goal.monthlyNeeded) {
        return {
            text: `No ritmo atual chega em ${monthShort(goal.projectedMonth)}. Para a data, guarde ${formatBRL(goal.monthlyNeeded)}/mês`,
            tone: 'warn',
        };
    }
    return { text: `No ritmo atual chega em ${monthShort(goal.projectedMonth)}`, tone: goal.onTrack ? 'good' : 'muted' };
}

export const TONE_CLASS = {
    good: 'text-brand',
    warn: 'text-warn-text',
    muted: 'text-muted',
} as const;