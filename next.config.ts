import type { NextConfig } from "next";

const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333/api/v1").origin;
const google = "https://accounts.google.com";

/**
 * Cabeçalhos de segurança de todas as páginas.
 * O que não quebra nada vai valendo já: o app não pode ser embutido em outro site
 * (frame-ancestors), plugins e <base> trocado ficam proibidos, e o endereço completo
 * não vaza para outros sites.
 */
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * A política completa (de onde vêm scripts, estilos e conexões) entra primeiro só como
 * relatório: o navegador avisa no console o que seria bloqueado, sem bloquear. Depois de
 * conferir que o login com Google e o resto não aparecem lá, ela passa a valer trocando o
 * nome do cabeçalho para Content-Security-Policy.
 * 'unsafe-inline' nos scripts: o Next injeta scripts inline na hidratação, e o script de
 * tema e sidebar do layout também é inline.
 */
const fullPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${google}`,
  `style-src 'self' 'unsafe-inline' ${google}`,
  `connect-src 'self' ${apiOrigin} ${google}`,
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
          // Só em produção: em desenvolvimento o Next usa eval e o console encheria de avisos
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Content-Security-Policy-Report-Only", value: fullPolicy }]
            : []),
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