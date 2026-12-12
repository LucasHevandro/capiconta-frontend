import type { CSSProperties } from 'react';
import s from './landing.module.css';

/** A moeda da logo, equilibrada na cabeça. */
function HeadCoin({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
    return (
        <>
            <ellipse cx={cx} cy={cy + ry * 0.7} rx={rx} ry={ry} fill="#C9971A" />
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#F2C14E" />
        </>
    );
}

/** Capivara relaxando numa banheira de água quente, com moedas subindo. */
export function HotSpringCapybara() {
    const coins = [
        { cx: 130, cy: 330, r: 11, delay: '0s' },
        { cx: 352, cy: 330, r: 9, delay: '1.3s' },
        { cx: 400, cy: 326, r: 7, delay: '2.6s' },
        { cx: 92, cy: 324, r: 8, delay: '3.4s' },
    ];
    return (
        <svg viewBox="0 0 480 420" className="block h-auto w-full" role="img" aria-label="Uma capivara relaxando numa banheira, com uma moeda na cabeça">
            <g fill="none" stroke="#dfe7e3" strokeWidth="4" strokeLinecap="round" opacity="0.5">
                <path className={s.steam} d="M110 230c-10-14 10-22 0-36s10-22 0-36" />
                <path className={s.steam} style={{ animationDelay: '1.2s' }} d="M372 236c-10-14 10-22 0-36s10-22 0-36" />
                <path className={s.steam} style={{ animationDelay: '2.1s' }} d="M406 262c-8-12 8-18 0-30s8-18 0-30" />
            </g>
            <ellipse cx="240" cy="338" rx="214" ry="74" fill="#2c4038" />
            <ellipse cx="240" cy="334" rx="194" ry="60" fill="#1f7f6b" />
            <ellipse cx="240" cy="300" rx="100" ry="58" fill="#A8774A" />
            <circle cx="182" cy="128" r="14" fill="#7E5530" />
            <circle cx="298" cy="128" r="14" fill="#7E5530" />
            <rect x="164" y="120" width="152" height="150" rx="64" fill="#A8774A" />
            <rect x="192" y="194" width="96" height="66" rx="32" fill="#8A5E36" />
            <circle cx="198" cy="184" r="9" fill="#C98A5B" opacity="0.55" />
            <circle cx="282" cy="184" r="9" fill="#C98A5B" opacity="0.55" />
            <ellipse className={s.blink} cx="206" cy="168" rx="7" ry="7.5" fill="#2A1A0E" />
            <ellipse className={s.blink} cx="274" cy="168" rx="7" ry="7.5" fill="#2A1A0E" />
            <ellipse cx="226" cy="222" rx="4.5" ry="3.5" fill="#2A1A0E" />
            <ellipse cx="254" cy="222" rx="4.5" ry="3.5" fill="#2A1A0E" />
            <path d="M228 240q12 8 24 0" fill="none" stroke="#2A1A0E" strokeWidth="3" strokeLinecap="round" />
            <g className={s.bob}>
                <HeadCoin cx={240} cy={110} rx={30} ry={9} />
                <ellipse cx="240" cy="110" rx="18" ry="5" fill="none" stroke="#C9971A" strokeWidth="2" />
            </g>
            <path d="M48 330H432V346C396 392 84 392 48 346Z" fill="#1f7f6b" />
            <ellipse cx="240" cy="330" rx="194" ry="22" fill="#2fa88d" opacity="0.9" />
            <ellipse className={s.ripple} cx="160" cy="330" rx="40" ry="8" fill="none" stroke="#dff7ef" strokeWidth="2" />
            <ellipse
                className={s.ripple}
                style={{ animationDelay: '1.5s' }}
                cx="330"
                cy="334"
                rx="40"
                ry="8"
                fill="none"
                stroke="#dff7ef"
                strokeWidth="2"
            />
            {coins.map((c) => (
                <g key={c.cx} className={s.coin} style={{ animationDelay: c.delay }}>
                    <circle cx={c.cx} cy={c.cy} r={c.r} fill="#F2C14E" stroke="#C9971A" strokeWidth="3" />
                </g>
            ))}
        </svg>
    );
}

/** Capivarinha que espia por trás da borda de um cartão. */
export function PeekingCapybara({ delay, className }: { delay: number; className?: string }) {
    return (
        <span className={className} style={{ display: 'block', height: 44, overflow: 'hidden' }} aria-hidden="true">
            <svg className={s.peek} style={{ display: 'block', animationDelay: `${delay}s` } as CSSProperties} width="76" height="56" viewBox="0 0 76 56">
                <circle cx="18" cy="12" r="7" fill="#7E5530" />
                <circle cx="58" cy="12" r="7" fill="#7E5530" />
                <rect x="8" y="8" width="60" height="64" rx="28" fill="#A8774A" />
                <ellipse className={s.blink} cx="27" cy="28" rx="3.6" ry="4" fill="#2A1A0E" />
                <ellipse className={s.blink} cx="49" cy="28" rx="3.6" ry="4" fill="#2A1A0E" />
                <rect x="22" y="38" width="32" height="22" rx="11" fill="#8A5E36" />
            </svg>
        </span>
    );
}

/** Capivara de óculos escuros, com a moeda na cabeça. */
export function CoolCapybara({ className }: { className?: string }) {
    return (
        <svg className={className} width="220" height="200" viewBox="0 0 220 200" role="img" aria-label="Capivara de óculos escuros">
            <circle cx="58" cy="40" r="15" fill="#7E5530" />
            <circle cx="162" cy="40" r="15" fill="#7E5530" />
            <rect x="34" y="30" width="152" height="160" rx="66" fill="#A8774A" />
            <rect x="62" y="110" width="96" height="70" rx="34" fill="#8A5E36" />
            <rect x="46" y="66" width="56" height="34" rx="14" fill="#12221d" stroke="#2A1A0E" strokeWidth="3" />
            <rect x="118" y="66" width="56" height="34" rx="14" fill="#12221d" stroke="#2A1A0E" strokeWidth="3" />
            <path d="M102 80h16" stroke="#2A1A0E" strokeWidth="4" />
            <path d="M58 74l14-4" stroke="#c7f36b" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
            <path d="M130 74l14-4" stroke="#c7f36b" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
            <ellipse cx="96" cy="138" rx="5" ry="4" fill="#2A1A0E" />
            <ellipse cx="124" cy="138" rx="5" ry="4" fill="#2A1A0E" />
            <path d="M94 158q16 12 32 0" fill="none" stroke="#2A1A0E" strokeWidth="3.5" strokeLinecap="round" />
            <HeadCoin cx={110} cy={19} rx={32} ry={10} />
        </svg>
    );
}