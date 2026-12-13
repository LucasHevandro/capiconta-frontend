import type { NextConfig } from "next";
import { sentryOrigin } from "./src/lib/sentry-options";

const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333/api/v1").origin;
const google = "https://accounts.google.com";
// Para onde o Sentry manda os erros (só com NEXT_PUBLIC_SENTRY_DSN definido)
const sentry = sentryOrigin(process.env.NEXT_PUBLIC_SENTRY_DSN) ?? "";

/**
 * Cabeçalhos de segurança de todas as páginas: o tipo dos arquivos não é adivinhado,
 * o endereço completo não vaza para outros sites, câmera e localização ficam desligadas e o
 * microfone só funciona no próprio site (ditado do lançamento rápido).
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Microfone só para o próprio site: o lançamento rápido aceita ditado por voz
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
];

/**
 * A política completa: de onde podem vir scripts, estilos, conexões e frames. Ficou um tempo
 * só como relatório (Report-Only) e agora vale de verdade: um script injetado de outro site
 * não roda, e nada é enviado para fora da API e do Google.
 * 'unsafe-inline' nos scripts: o Next injeta scripts inline na hidratação, e o script de
 * tema e sidebar do layout também é inline.
 */
const fullPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${google}`,
  `style-src 'self' 'unsafe-inline' ${google}`,
  `connect-src 'self' ${apiOrigin} ${google} ${sentry}`.trim(),
  `frame-src ${google}`,
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...securityHeaders,
          // Em desenvolvimento o Next usa eval e WebSocket do recarregamento: só a parte que não
          // atrapalha (não ser embutido em outro site, sem plugins nem <base> trocado)
          {
            key: "Content-Security-Policy",
            value:
              process.env.NODE_ENV === "production"
                ? fullPolicy
                : "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
      {
        // O navegador sempre busca a versão nova do service worker
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;