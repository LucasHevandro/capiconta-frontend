import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: '/',
        name: 'Capiconta',
        short_name: 'Capiconta',
        description: 'Seu dinheiro, de boa.',
        lang: 'pt-BR',
        start_url: '/inicio',
        scope: '/',
        display: 'standalone',
        background_color: '#f4f3ee',
        theme_color: '#12221d',
        categories: ['finance'],
        icons: [
            { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
                src: '/icons/maskable-512',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
        shortcuts: [
            { name: 'Novo lançamento', url: '/lancamentos?novo=1' },
            { name: 'Visão geral', url: '/inicio' },
            { name: 'Dívidas', url: '/dividas' },
        ],
    };
}