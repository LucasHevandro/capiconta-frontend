import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { CapiIcon } from '@/components/brand/capi-logo';
import { CoolCapybara, HotSpringCapybara, PeekingCapybara } from '@/components/landing/capybaras';
import { EXTRAS, FEATURES, MARQUEE } from '@/components/landing/content';
import { cn } from '@/lib/utils';
import s from '@/components/landing/landing.module.css';

export const metadata: Metadata = {
  title: 'Capiconta: saiba quanto sobra antes do mês acabar',
  description:
    'Lançamentos, contas fixas, holerite, cartões, dívidas, metas e investimentos num lugar só. Grátis, no celular e no computador.',
  openGraph: {
    title: 'Capiconta: saiba quanto sobra antes do mês acabar',
    description: 'Suas finanças num lugar só, com previsão dos próximos meses. Grátis.',
    locale: 'pt_BR',
    type: 'website',
  },
};

const primaryCta = cn(
  s.cta,
  'inline-flex min-h-12 items-center rounded-[14px] bg-[#c7f36b] px-6 font-bold text-[#12221d]',
);
const secondaryCta =
  'inline-flex min-h-12 items-center rounded-[14px] border border-[#3a4d45] px-6 font-semibold text-[#f4f3ee] hover:border-[#c7f36b]';

const FORECAST_BARS = [38, 52, 47, 68, 100];

/**
 * Página de apresentação: aberta para quem não está logado (quem já entrou vai direto para
 * /inicio, pelo proxy). Cores fixas, iguais no tema claro e no escuro.
 */
export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#f4f3ee] text-[#15201c]">
      <div className="relative overflow-hidden bg-[#12221d] text-[#f4f3ee]">
        <header className="relative z-10 mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[#f4f3ee]">
            <span className="grid size-10 place-items-center rounded-xl bg-[#1d3129]">
              <CapiIcon className="size-7" />
            </span>
            <span className="font-display text-2xl font-bold tracking-tight">capiconta</span>
          </Link>
          <nav aria-label="Principal" className="flex flex-wrap items-center gap-2 text-[15px]">
            <a href="#recursos" className="px-3 py-2.5 text-[#dfe7e3] hover:text-white max-sm:hidden">
              Recursos
            </a>
            <Link href="/login" className="rounded-full border border-[#3a4d45] px-4 py-2.5 font-semibold hover:border-[#c7f36b]">
              Entrar
            </Link>
            <Link href="/cadastro" className={cn(s.cta, 'rounded-full bg-[#c7f36b] px-[18px] py-2.5 font-semibold text-[#12221d]')}>
              Criar conta grátis
            </Link>
          </nav>
        </header>

        <section className="relative mx-auto flex max-w-[1160px] flex-wrap items-center gap-10 px-6 pt-8 pb-[72px]">
          <div className={cn(s.pop, 'flex min-w-0 flex-[1_1_420px] flex-col gap-5')}>
            <span className="self-start rounded-full bg-[#1d3129] px-3 py-1.5 text-[13px] font-semibold text-[#c7f36b]">
              Grátis · no celular e no computador
            </span>
            <h1 className="font-display text-[clamp(40px,5.8vw,66px)] leading-[1.02] font-bold tracking-tight">
              Saiba quanto sobra antes do mês acabar.
            </h1>
            <p className="max-w-[520px] text-lg leading-relaxed text-[#dfe7e3]">
              O Capiconta junta lançamentos, contas fixas, cartões, dívidas, metas e investimentos num lugar só. Você vê o
              que vem pela frente e fica tranquilo como uma capivara no ofurô.
            </p>
            <div className="mt-1 flex flex-wrap gap-3">
              <Link href="/cadastro" className={primaryCta}>
                Criar conta grátis
              </Link>
              <Link href="/login" className={secondaryCta}>
                Já tenho conta
              </Link>
            </div>
          </div>

          <div className="relative mx-auto min-w-0 max-w-[520px] flex-[1_1_420px]">
            <p
              className={cn(
                s.bob,
                'absolute top-[4%] left-[2%] z-10 rounded-[16px_16px_16px_4px] bg-[#f4f3ee] px-3.5 py-2.5 text-sm font-semibold text-[#15201c] shadow-[0_10px_30px_rgba(0,0,0,0.3)]',
              )}
            >
              Ufa! Sobram <span className="text-[#0f5c46]">R$ 1.284,50</span> este mês.
            </p>
            <HotSpringCapybara />
            <div
              className={cn(
                s.float,
                'absolute right-0 -bottom-[18px] flex w-[56%] min-w-[210px] max-sm:relative max-sm:bottom-auto max-sm:-mt-4 max-sm:w-full flex-col gap-2.5 rounded-[20px] bg-[#f4f3ee] p-3.5 text-[#15201c] shadow-[0_24px_50px_rgba(0,0,0,0.4)]',
              )}
            >
              <p className="text-xs text-[#5b6762]">Previsão · próximos meses</p>
              <div className="flex h-16 items-end gap-1.5" role="img" aria-label="Sobra prevista nos próximos meses, subindo">
                {FORECAST_BARS.map((height, i) => (
                  <div
                    key={i}
                    className={cn(s.growY, 'flex-1 rounded-t bg-[#0F8F7A]')}
                    style={{ height: `${height}%`, opacity: 0.55 + i * 0.11, animationDelay: `${0.2 + i * 0.15}s` }}
                  />
                ))}
              </div>
              <p className="text-[13px] font-semibold">Março: sobra R$ 2.020,10</p>
            </div>
          </div>
        </section>
      </div>

      <div className="overflow-hidden border-b-2 border-[#12221d] bg-[#c7f36b] py-3.5 text-[#12221d]" aria-hidden="true">
        <div className={cn(s.marquee, 'flex w-max')}>
          {[...MARQUEE, ...MARQUEE].map((word, i) => (
            <span key={i} className="inline-flex items-center gap-[18px] pr-[18px] font-display text-xl font-bold whitespace-nowrap">
              {word}
              <svg width="16" height="16" viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="6.5" fill="#F2C14E" stroke="#12221d" strokeWidth="1.5" />
              </svg>
            </span>
          ))}
        </div>
      </div>

      <main>
        <section id="recursos" className="mx-auto flex max-w-[1160px] scroll-mt-6 flex-col gap-3 px-6 pt-[88px] pb-2">
          <p className="text-sm font-semibold text-[#0f5c46]">O que dá para fazer</p>
          <h2 className="max-w-[720px] font-display text-[clamp(30px,3.6vw,44px)] leading-[1.1] font-bold tracking-tight">
            Do salário que entra à dívida que acaba, tudo conversa.
          </h2>
        </section>

        {FEATURES.map((f, i) => (
          <section key={f.tag} className={cn(s.reveal, 'mx-auto max-w-[1160px] px-6 py-12')}>
            <div className={cn('flex flex-wrap items-center gap-12', i % 2 === 1 && 'flex-row-reverse')}>
              <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3.5">
                <span className="self-start rounded-full bg-[#c7f36b] px-2.5 py-1 text-[13px] font-bold text-[#12221d]">{f.tag}</span>
                <h3 className="font-display text-[clamp(26px,2.8vw,34px)] leading-[1.15] font-bold tracking-tight">{f.title}</h3>
                <p className="text-[17px] leading-relaxed text-[#3f4b46]">{f.text}</p>
                <ul className="mt-1 flex flex-col gap-2.5">
                  {f.points.map((point) => (
                    <li key={point} className="flex gap-2.5 text-[15px] leading-normal">
                      <Check className="mt-0.5 size-5 shrink-0 text-[#0F8F7A]" strokeWidth={2.4} aria-hidden />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative min-w-0 flex-[1_1_420px] pt-10">
                <PeekingCapybara delay={i * 1.4} className={cn('absolute top-0', i % 2 === 1 ? 'left-9' : 'right-9')} />
                <div className="relative z-10 flex flex-col gap-3.5 rounded-3xl border-2 border-[#12221d] bg-white p-6 shadow-[8px_8px_0_#12221d]">
                  <p className="text-[13px] text-[#5b6762]">{f.card.label}</p>
                  <p className="font-display text-[34px] leading-tight font-bold">{f.card.value}</p>
                  <p className="-mt-1.5 text-sm text-[#5b6762]">{f.card.sub}</p>
                  <div className="flex flex-col border-t border-[#f0efe8]">
                    {f.rows.map((row, k) => (
                      <div key={row.label} className="flex items-center gap-3 border-b border-[#f0efe8] py-3 text-sm">
                        <span className="min-w-0 flex-1">{row.label}</span>
                        <span className="h-2 w-24 overflow-hidden rounded bg-[#ecebe4]">
                          <span
                            className={cn(s.grow, 'block h-full rounded')}
                            style={{ width: `${row.percent}%`, background: row.color, animationDelay: `${0.3 + k * 0.2}s` }}
                          />
                        </span>
                        <span className="w-[104px] text-right font-semibold">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        ))}

        <section className="mx-auto flex max-w-[1160px] flex-col gap-6 px-6 pt-14 pb-6">
          <h2 className="font-display text-[clamp(26px,3vw,36px)] font-bold tracking-tight">E mais</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
            {EXTRAS.map((e) => (
              <div key={e.title} className={cn(s.reveal, 'flex flex-col gap-1.5 rounded-[18px] border border-[#e4e2d9] bg-white p-[18px]')}>
                <h3 className="font-display text-lg font-bold">{e.title}</h3>
                <p className="text-[15px] leading-normal text-[#3f4b46]">{e.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1160px] px-6 pt-[72px] pb-[88px]">
          <div className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[32px] bg-[#12221d] p-[clamp(32px,6vw,64px)] text-[#f4f3ee]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              {Array.from({ length: 10 }, (_, k) => (
                <span
                  key={k}
                  className={cn(s.fall, 'absolute top-0 rounded-full border-2 border-[#C9971A] bg-[#F2C14E]')}
                  style={{
                    left: `${6 + k * 9.3}%`,
                    width: 10 + (k % 3) * 4,
                    height: 10 + (k % 3) * 4,
                    animationDelay: `${(k * 0.7) % 5}s`,
                    animationDuration: `${4 + (k % 4)}s`,
                  }}
                />
              ))}
            </div>
            <div className="relative min-w-0 flex-[1_1_380px]">
              <h2 className="font-display text-[clamp(32px,4.2vw,50px)] leading-[1.05] font-bold tracking-tight">
                Contas em dia.
                <br />
                Calma de capivara.
              </h2>
              <p className="mt-3 mb-6 text-[17px] text-[#dfe7e3]">
                Crie sua conta grátis em um minuto e cadastre o primeiro salário.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/cadastro" className={primaryCta}>
                  Criar conta grátis
                </Link>
                <Link href="/login" className={secondaryCta}>
                  Entrar
                </Link>
              </div>
            </div>
            <CoolCapybara className={cn(s.bob, 'relative max-w-full shrink-0')} />
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e4e2d9]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-6 py-7 text-sm text-[#5b6762]">
          <span>
            <span className="font-display font-bold text-[#15201c]">capiconta</span> · © 2026
          </span>
          <span className="flex flex-wrap gap-x-[18px] gap-y-1">
            <Link href="/privacidade" className="text-[#0f5c46] hover:underline">
              Privacidade
            </Link>
            <Link href="/termos" className="text-[#0f5c46] hover:underline">
              Termos
            </Link>
            <Link href="/login" className="text-[#0f5c46] hover:underline">
              Entrar
            </Link>
            <Link href="/cadastro" className="text-[#0f5c46] hover:underline">
              Criar conta
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}