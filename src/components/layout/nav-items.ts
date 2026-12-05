import {
    CreditCard,
    HandCoins,
    House,
    ListOrdered,
    PieChart,
    Repeat,
    Settings,
    Target,
    TrendingUp,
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
    { label: 'Metas', icon: Target, href: '/metas' },
    { label: 'Configurações', icon: Settings, href: '/configuracoes' },
];