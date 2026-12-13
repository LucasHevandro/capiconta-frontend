import {
    BarChart3,
    Calculator,
    CreditCard,
    HandCoins,
    House,
    ListOrdered,
    PieChart,
    Repeat,
    Settings,
    Target,
    TrendingUp,
    Wallet,
    type LucideIcon,
} from 'lucide-react';

export interface NavItem {
    label: string;
    icon: LucideIcon;
    /** null = tela ainda não construída ("em breve") */
    href: string | null;
}

export const NAV_ITEMS: NavItem[] = [
    { label: 'Visão geral', icon: House, href: '/inicio' },
    { label: 'Lançamentos', icon: ListOrdered, href: '/lancamentos' },
    { label: 'Contas fixas', icon: Repeat, href: '/contas-fixas' },
    { label: 'Cartões', icon: CreditCard, href: '/cartoes' },
    { label: 'Orçamento', icon: PieChart, href: '/orcamento' },
    { label: 'Dívidas', icon: HandCoins, href: '/dividas' },
    { label: 'Previsão', icon: TrendingUp, href: '/previsao' },
    { label: 'Relatórios', icon: BarChart3, href: '/relatorios' },
    { label: 'Metas', icon: Target, href: '/metas' },
    { label: 'Investimentos', icon: Wallet, href: '/investimentos' },
    { label: 'Simuladores', icon: Calculator, href: '/simuladores' },
    { label: 'Configurações', icon: Settings, href: '/configuracoes' },
];

/** Iniciais do nome para o avatar ("Lucas Hevandro" → "LH"). */
export function initials(name?: string) {
    if (!name) return '';
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)![0] : '')).toUpperCase();
}