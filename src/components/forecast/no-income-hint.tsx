import Link from 'next/link';
import { Repeat } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Forecast } from '@/core/domain/forecast/forecast.types';

/**
 * Sem nenhuma entrada no horizonte, a previsão só desce e o alerta de "saldo negativo"
 * assusta sem ajudar. Quem acabou de criar a conta costuma ter lançado o salário avulso,
 * e só conta fixa (ou valor previsto) entra nos meses seguintes.
 */
export function forecastHasNoIncome(f: Forecast) {
    return f.items.every((i) => Number(i.income) === 0);
}

export function NoIncomeHint({ className }: { className?: string }) {
    return (
        <div className={cn('flex items-start gap-2.5 rounded-xl bg-brand-soft px-3.5 py-3 text-sm', className)}>
            <Repeat className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <p>
                A previsão ainda não tem nenhuma entrada nos próximos meses. Cadastre seu salário como conta fixa de{' '}
                <strong>entrada</strong> para ver quanto sobra de verdade.{' '}
                <Link href="/contas-fixas" className="font-medium whitespace-nowrap text-brand hover:underline">
                    Cadastrar renda fixa
                </Link>
            </p>
        </div>
    );
}