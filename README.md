# Capiconta — frontend

Controle financeiro pessoal: lançamentos, cartões e faturas, contas fixas, dívidas com
plano de quitação, metas, orçamento e previsão de saldo. Funciona como PWA no celular.

Next.js 16 (App Router), React 19, Tailwind 4 e TanStack Query. A API fica no repositório
[capiconta-backend](https://github.com/LucasHevandro/capiconta-backend).

## Rodando

Precisa do Node 22.12 ou mais novo e da API rodando (veja o README do backend).

```bash
npm install
cp .env.example .env.local   # ajuste se a API não estiver em localhost:3333
npm run dev                  # http://localhost:3000
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção |
| `npm run typecheck` | confere os tipos (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm test` | testes (Vitest) |
| `npm run test:watch` | testes rodando a cada alteração |

O CI (`.github/workflows/ci.yml`) roda tipos, lint, testes e build a cada push e PR.

## Organização

```
src/
  app/              telas (App Router); (app) = telas que exigem login
  components/       componentes compartilhados (ui, layout, marca)
  core/domain/      tipos e contratos de cada assunto (conta, lançamento, dívida…)
  infrastructure/   cliente HTTP, sessão e repositórios que falam com a API
  hooks/            hooks do TanStack Query por assunto
  lib/              funções puras: formatação, regras de fatura, parcelas
  providers/        providers do React (query, repositórios, Google, sessão)
  proxy.ts          redireciona para o login quem não tem sessão
```

## Sessão

- O access token (15 min) e o refresh token (7 dias) ficam no `localStorage`. Um cookie
  `cc_session=1`, sem token, só avisa o `proxy.ts` que há sessão.
- O interceptor em `infrastructure/http/api-client.ts` renova o access token quando a API
  responde 401: um refresh por vez, com trava entre abas (`navigator.locks`). A sessão só
  acaba quando a API recusa o refresh token; sem internet, a sessão continua.
- Sair numa aba tira as outras (`providers/session-sync.tsx`).

## Testes

Ficam ao lado do código (`*.test.ts`). Funções puras rodam em Node; os que precisam de
navegador começam com `// @vitest-environment jsdom`.

As regras de fatura em `lib/card-invoice.ts` são uma cópia das do backend
(`src/cards/invoice.ts`), usadas só para a prévia no formulário. Os testes de lá e de cá
usam os mesmos casos: se a regra mudar num lado, mude no outro.