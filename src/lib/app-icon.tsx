import { ImageResponse } from 'next/og';

const FOREST = '#12221d';

/** Mesma capivara do CapiIcon, em SVG puro para virar imagem. */
const CAPI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<circle cx="17" cy="18" r="5.5" fill="#7E5530"/>
<circle cx="47" cy="18" r="5.5" fill="#7E5530"/>
<rect x="10" y="16" width="44" height="42" rx="18" fill="#A8774A"/>
<rect x="17" y="36" width="30" height="20" rx="10" fill="#8A5E36"/>
<circle cx="22" cy="30" r="2.6" fill="#2A1A0E"/>
<circle cx="42" cy="30" r="2.6" fill="#2A1A0E"/>
<ellipse cx="27" cy="43" rx="2" ry="1.5" fill="#2A1A0E"/>
<ellipse cx="37" cy="43" rx="2" ry="1.5" fill="#2A1A0E"/>
<ellipse cx="32" cy="14" rx="10" ry="3.4" fill="#C9971A"/>
<ellipse cx="32" cy="12" rx="10" ry="3.4" fill="#F2C14E"/>
</svg>`;

const CAPI_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(CAPI_SVG).toString('base64')}`;

interface AppIconOptions {
    size: number;
    /** Fração do lado ocupada pela capivara. Ícones maskable precisam de mais margem. */
    scale?: number;
    /** Cantos arredondados (favicon). Ícones de app ficam quadrados: o sistema aplica a máscara. */
    rounded?: boolean;
}

export function renderAppIcon({ size, scale = 0.7, rounded = false }: AppIconOptions) {
    const capi = Math.round(size * scale);

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: FOREST,
                    borderRadius: rounded ? size * 0.22 : 0,
                }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={CAPI_DATA_URI} width={capi} height={capi} alt="" />
            </div>
        ),
        { width: size, height: size },
    );
}