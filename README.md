# KHROMA CRM

CRM multi-tenant de licenciamento, gestão comercial, estoque/rastreio de equipamentos e cobrança recorrente para operações de segurança e automação.

- **Stack:** Next.js 15 (App Router, Turbopack) · React 19 · TypeScript 5.9 (`strict`) · Prisma 6 · PostgreSQL 16+ (com RLS `FORCE`) · Tailwind CSS 4 · Vitest 4
- **Gerenciador de pacotes:** `pnpm` 9+ (obrigatório — nunca use `npm` ou `yarn`)
- **Idioma:** código em inglês; UI, mensagens e documentação em pt-BR

## Início rápido (5 passos)

```bash
pnpm install
cp .env.example .env.local   # preencha DATABASE_URL (khroma_db), SEED_SUPPORT_EMAIL e SEED_SUPPORT_PASSWORD
pnpm db:deploy               # aplica migrations no banco LOCAL (via scripts/prisma-local.mjs)
pnpm exec tsx --env-file=.env.local prisma/seed.ts   # cria OPERADORA e primeiro SUPORTE (carrega .env.local)
pnpm dev                     # abre em http://localhost:3000
```

> **Primeira vez no projeto?** Leia **[`docs/ONBOARDING.md`](./docs/ONBOARDING.md)** — lá estão o mapa da arquitetura, as armadilhas de RLS/Prisma, as receitas do dia a dia e as pendências para quem assume o projeto.

## Comandos principais

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento (`http://localhost:3000`) |
| `pnpm build` | `prisma generate && next build --turbopack` |
| `pnpm test` | Suíte completa de testes (`vitest run`) |
| `pnpm lint` | ESLint com regras de arquitetura e tamanho |
| `pnpm typecheck` | Checagem TypeScript (`tsc --noEmit`) |
| `pnpm deps:check` | Fronteiras de dependência (`dependency-cruiser`) |
| `pnpm deadcode` | Detecção de código/exports mortos (`knip`) |
| `pnpm verificar` | Portão completo (`scripts/verificar.sh --trilha sistema`) |
| `pnpm db:deploy` | Aplica migrations no banco **local** (`khroma_db`) |
| `pnpm db:deploy:remote` | Aplica migrations no banco **remoto** (`.env`) — cuidado! |
| `pnpm db:test:migrate` | Aplica migrations no banco de testes (`khroma_db_test`) |
| `node scripts/docs-drift.mjs` | Verifica se `docs/` e os Peanuts batem com o repositório |

## Documentação

O índice canônico e o roteiro de leitura ficam em **[`docs/README.md`](./docs/README.md)**.

- [`docs/ONBOARDING.md`](./docs/ONBOARDING.md) — Guia prático de entrada e transição de equipe (Dia 1)
- [`docs/ste-dev.md`](./docs/ste-dev.md) — *System of Record*: decisões técnicas, RLS, segurança e dívidas
- [`docs/glossario.md`](./docs/glossario.md) — Vocabulário controlado (nomes canônicos de domínio e UI)
- [`docs/ESQUEMA_BANCO.md`](./docs/ESQUEMA_BANCO.md) — Tabelas, enums e políticas RLS
- [`docs/ARQUITETURA_UML.md`](./docs/ARQUITETURA_UML.md) — Diagramas de sequência e ER macro
