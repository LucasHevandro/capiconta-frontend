/**
 * Leva o resultado do simulador de meta para o formulário de Metas, pelo endereço:
 * /metas?nova=1&valor=10000&prazo=2027-12
 */
export interface SimulatedGoal {
    target: number;
    /** Último dia do mês do prazo (AAAA-MM-DD), como o campo de data da meta espera */
    targetDate: string | null;
}

export function goalFromSimulationHref(target: number, deadline: string): string {
    const params = new URLSearchParams({ nova: '1', valor: target.toFixed(2) });
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(deadline)) params.set('prazo', deadline);
    return `/metas?${params.toString()}`;
}

/** null quando o endereço não pede uma meta nova vinda do simulador. */
export function readSimulatedGoal(params: URLSearchParams): SimulatedGoal | null {
    if (params.get('nova') !== '1') return null;
    const value = Number(params.get('valor'));
    const target = Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0;
    const month = params.get('prazo') ?? '';
    let targetDate: string | null = null;
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
    if (match) {
        const lastDay = new Date(Number(match[1]), Number(match[2]), 0).getDate();
        targetDate = `${month}-${String(lastDay).padStart(2, '0')}`;
    }
    return { target, targetDate };
}