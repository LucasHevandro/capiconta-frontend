import { renderAppIcon } from '@/lib/app-icon';

const VARIANTS = {
    '192': { size: 192 },
    '512': { size: 512 },
    // Área segura do maskable é o círculo central de 80%: capivara menor
    'maskable-512': { size: 512, scale: 0.5 },
} as const;

type Variant = keyof typeof VARIANTS;

export function generateStaticParams() {
    return Object.keys(VARIANTS).map((variant) => ({ variant }));
}

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ variant: string }> },
) {
    const { variant } = await params;
    const options = VARIANTS[variant as Variant];
    if (!options) return new Response('Not found', { status: 404 });

    return renderAppIcon(options);
}