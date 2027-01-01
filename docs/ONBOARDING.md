# Guia de Onboarding & Transição de Equipe — KHROMA CRM

Este guia foi escrito para que um desenvolvedor que **acabou de chegar** consiga subir o projeto, entender como ele funciona por dentro e fazer a primeira entrega com segurança — sem precisar adivinhar convenções antigas.

> **Fonte única de verdade** para versão do schema e commit base: [`docs/README.md`](./README.md).

---

## 1. O que o sistema faz (em 1 minuto)

O KHROMA é um CRM multi-tenant para operação comercial e técnica de serviços de segurança e automação. A hierarquia tem **5 níveis**:

```text
SUPORTE (Operadora KHROMA)
  └── Gestor / Master (gerencia uma carteira comercial)
        └── Integrador (responsável técnico; pode ter conta Asaas própria)
              ├── Funcionário / Coordenador (equipe delegada do Gestor ou Integrador)
              └── Organização consumidora (cliente final — tenant isolado)
```

O fluxo central é: o **SUPORTE** licencia o **Gestor**, o **Gestor** licencia o **Integrador**, o **Integrador** habilita serviços em equipamentos da **Organização consumidora** e vende **Direitos de Uso**. No vencimento, a cobrança é gerada via Asaas (com taxa operacional de R$ 2,00 por transação do consumidor final) e o pagamento reativa o item automaticamente.

> **Visão visual:** veja o fluxograma ponta a ponta e o mapa de dependências entre módulos em [`ARQUITETURA_UML.md`](./ARQUITETURA_UML.md) (§5 e §6).

---

## 2. Subindo o ambiente local ("Dia 1")

### Pré-requisitos
- Node.js **22+** (`engines` em `package.json`)
- `pnpm` **9+** (não use `npm` nem `yarn` — há trava em `scripts/verificar.sh`)
- PostgreSQL **16+** acessível localmente

### Passo a passo

1. **Instale dependências** (gera também o Prisma Client via `postinstall`):
   ```bash
   pnpm install
   ```
2. **Crie `.env.local`** a partir de [`.env.example`](../.env.example):
   ```bash
   cp .env.example .env.local
   ```
   - `DATABASE_URL` local **precisa conter `khroma_db`** (e **não** `khroma_db_test`). O wrapper [`scripts/prisma-local.mjs`](../scripts/prisma-local.mjs) valida isso para impedir migration acidental no banco remoto. Exemplo local (`.env.example` traz apenas o formato remoto Neon):
     ```text
     DATABASE_URL="postgresql://postgres:postgres@localhost:5432/khroma_db"
     ```
   - Para `pnpm db:test:migrate`, configure `DATABASE_TEST_URL` apontando para um PostgreSQL de teste isolado cujo nome de database seja exatamente `khroma_db_test`. O script prioriza a variável de ambiente e depois `.env.local`/`.env`; nunca use a URL de produção.
   - Para validar RLS no banco local, crie uma vez um role sem bypass e conceda acesso de tabela/sequência:
     ```sql
     CREATE ROLE khroma_rls_test NOLOGIN NOSUPERUSER NOBYPASSRLS;
     GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO khroma_rls_test;
     GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO khroma_rls_test;
     ```
     Depois execute `pnpm db:test:rls`. O teste exige um `DATABASE_TEST_URL` de `khroma_db_test`; não o rode como superuser nem contra produção.
   - `SEED_SUPPORT_EMAIL` e `SEED_SUPPORT_PASSWORD` são obrigatórios para o seed (a validação atual em `prisma/seed.ts` exige ao menos 8 caracteres, mas o `.env.example` recomenda 12+ — use 12+!).
   - Para habilitar o papel `PROCESSADOR` (XEQMATE) localmente, defina `SEED_PROCESSOR_ORG_NAME`, `SEED_PROCESSOR_NAME`, `SEED_PROCESSOR_EMAIL` e `SEED_PROCESSOR_PASSWORD` e rode `pnpm db:seed:processor` (`scripts/seed-processor.ts`).
   - `FIELD_ENCRYPTION_KEY` (64 hex chars / 32 bytes), `FIELD_HASH_PEPPER` e `RATE_LIMIT_KEY_SECRET` (mín. 32 bytes, mesmo valor em todas as instâncias) são necessários para os fluxos correspondentes.
   - Segredos de integração (`ASAAS_*`, `LEAD_INGESTION_SECRET`, `ACCEPTANCE_PROOF_SECRET`, `XEQMATE_*`) são *fail-closed* fora de `test`.
3. **Aplique as migrations no banco local:**
   ```bash
   pnpm db:deploy
   ```
   > **Por que não rodar `prisma migrate deploy` direto?** Porque o Prisma CLI sempre lê `.env` (que pode apontar para o banco remoto), enquanto o Next.js lê `.env.local`. `pnpm db:deploy` força o alvo local via `scripts/prisma-local.mjs`.
4. **Rode o seed idempotente da operadora** (pode rodar mais de uma vez sem sobrescrever senhas):
   ```bash
   pnpm exec tsx --env-file=.env.local prisma/seed.ts
   ```
   > **Atenção:** `pnpm db:seed` (`tsx prisma/seed.ts`) lê `process.env` direto e **não** carrega `.env.local` sozinho — por isso passamos `--env-file=.env.local` (ou exporte as variáveis no shell antes).
   O seed cria a organização `OPERADORA`, o primeiro usuário `SUPORTE` (com `mfaEnabled: false` para ativação no primeiro acesso), a `supportDeadlineConfig` (v1, se ausente) e define `settlementDay: 10` em organizações `PARCEIRA` com `INTEGRADOR` sem esse campo.
5. **Suba o servidor e valide:**
   ```bash
   pnpm dev
   ```
   Acesse `http://localhost:3000/entrar`. Em outro terminal, rode o portão de checagem (no Windows exige Git Bash ou WSL no `PATH` por usar `bash`):
   ```bash
   pnpm verificar
   ```

---

## 3. Mapa mental do código

```text
prisma/
├── schema.prisma          # Schema canônico (contagem atual em docs/README.md)
├── migrations/            # Migrations SQL (incluem políticas RLS e funções SQL)
└── seed.ts                # Bootstrap idempotente OPERADORA + SUPORTE

src/
├── app/                   # Next.js App Router (páginas, layouts, Server Actions, rotas /api)
│   ├── entrar/            # Login e sessão
│   ├── painel/            # Área autenticada por perfil
│   ├── academy/           # Conteúdo/academia
│   ├── privacidade/       # Páginas públicas LGPD
│   ├── termos/            # Termos públicos
│   └── api/               # Webhooks, vitals, health, ingestão
├── server/                # Kernel transversal (NÃO coloque regra de domínio aqui)
│   ├── tenant-transaction.ts  # executeTenantTransaction / executeOperatorTransaction
│   ├── authorize.ts           # RBAC por permissão atômica (assertAuthorized)
│   ├── permissions.ts         # Catálogo de permissões
│   ├── role-permissions.ts    # Matriz papel → permissões
│   ├── session.ts             # Sessão e getCachedSession() / getCachedPassiveSession()
│   ├── session-store.ts       # Persistência de sessão (idle 30 min, absoluto 8h, throttle 5 min)
│   ├── catalog-cache.ts       # Cache global não-PII do catálogo (120s, tags)
│   ├── global-config-cache.ts # Cache global não-PII de políticas/prazos/geo (120s, tags)
│   ├── audit.ts               # recordAudit (append-only)
│   ├── rate-limit-pg.ts       # Rate limit persistente (PostgreSQL)
│   ├── rate-limit.ts          # Rate limit local/teste (sliding window FIFO)
│   ├── persistence-errors.ts  # Tradução de erros Prisma (ex.: P2002 → conflito)
│   └── respond.ts / errors.ts # Contrato de resposta e erros
├── modules/               # Fatias verticais por domínio (14 módulos)
│   ├── billing/           # Cobrança, Asaas, fechamento, acesso  [Peanut]
│   ├── equipment/         # Inventário S/N, rastreio, kits, F40  [Peanut]
│   ├── contracts/         # Contas de consumidor, itens, licenças [Peanut]
│   ├── catalog/           # Produtos, planos, preços, políticas  [Peanut]
│   ├── hierarchy/         # Gestor, Integrador, carteira, equipe [Peanut]
│   ├── distribution/      # Apuração e distribuição de repasses  [Peanut]
│   ├── compliance/        # Termos, aceites, privacidade/LGPD    [Peanut]
│   ├── locations/         # Cidades, regiões, unidades, mapas    [Peanut]
│   ├── notifications/     # Notificações internas e envio        [Peanut]
│   ├── auth/              # Fluxo de login, lockout, MFA
│   ├── leads/             # Caixa de entrada e ingestão de leads
│   ├── onboarding/        # Primeiro acesso e cadastros iniciais
│   ├── outbox/            # Fila transacional (outbox_events)
│   └── error-reports/     # Reporte de erro (sem imagem, LGPD)
└── lib/                   # Helpers puros e singleton Prisma (src/lib/prisma.ts)
```

> **Dica de navegação:** dentro de `src/modules/<nome>/`, procure primeiro o `README.md` (**Peanut**). Ele resume em ~30 linhas o papel do módulo, os entrypoints reais e as invariantes antes de você abrir dezenas de arquivos.

---

## 4. Glossário de bolso (as 4 trocas que mais confundem)

Para o vocabulário completo, consulte [`glossario.md`](./glossario.md). As quatro equivalências abaixo aparecem o tempo todo no código e no banco:

| Nome na UI / Negócio | Nome no código (Prisma / TS) | Nome legado no PostgreSQL |
|---|---|---|
| **Direito de Uso** | `UserSeat` | `user_seats` |
| **Kit** | `EquipmentKit` / `isKit` | `equipment_combos` / `is_combo` (`@@map`) |
| **Fornecedor** | `FORNECEDOR` | `SPE` no enum `participation_actor` (`@map`) |
| **Operadora** | `OPERADORA` | Organização raiz do `SUPORTE` |

---

## 5. Como o isolamento funciona (RBAC + RLS)

Toda leitura/escrita de negócio **precisa** passar pelos dois portões na **mesma transação**:

1. **RBAC na borda (`src/server/authorize.ts`):** checa uma permissão atômica (ex.: `'license:item:create'`), **nunca** `role === 'X'`.
2. **RLS no banco (`src/server/tenant-transaction.ts`):** injeta variáveis com escopo **de transação** (`set_config(..., true)`):
   - `app.current_organization_id`
   - `app.current_actor_id`
   - `app.current_scope`
   - `app.current_manager_id` (resolvido automaticamente quando `scope === 'INTEGRADOR'`)

Por que **nunca** usar `SET` de sessão? Porque um pooler em modo `transaction` (PgBouncer/Neon) reaproveita a conexão entre clientes e vazaria dados de um tenant para outro.

Diagrama visual do fluxo: [`ARQUITETURA_UML.md`](./ARQUITETURA_UML.md) §2.

---

## 6. Receitas do dia a dia

### Criar ou alterar uma Server Action
1. Obtenha a sessão via `getCachedSession()` (`src/server/session.ts`).
2. Valide a entrada com **Zod** (`zod` v4).
3. Chame o serviço dentro de `executeTenantTransaction(session, '<permissao>', async (tx, s) => { ... })`.
4. Registre alterações críticas com `recordAudit(...)` (`src/server/audit.ts`).
5. Retorne DTO sanitizado — nunca exponha entidade crua do Prisma com campos sensíveis.

### Criar uma nova migration (com atenção a RLS)
1. Edite `prisma/schema.prisma`.
2. Gere e aplique localmente:
   ```bash
   pnpm db:migrate
   ```
3. Se criou tabela nova multi-tenant, confira no SQL gerado se ela tem `ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY` e policies explícitas usando `current_setting('app.current_*', true)`.
4. Sincronize o banco de testes:
   ```bash
   pnpm db:test:migrate
   ```
5. Atualize as contagens **apenas** em [`docs/README.md`](./README.md) (fonte única) e rode `node scripts/docs-drift.mjs`.

### Rodar testes e checagens
```bash
pnpm test src/server/authorize.test.ts   # um arquivo específico
pnpm test                                # suíte inteira (Vitest)
pnpm db:test:rls                         # integração RLS por escopo de papel (khroma_db_test)
pnpm db:test:rate-limit                  # concorrência do rate limit em PostgreSQL
pnpm lint                                # ESLint (inclui limites de tamanho/complexidade)
pnpm typecheck                           # tsc --noEmit
pnpm deps:check                          # dependency-cruiser
pnpm verificar                           # portão completo STE-DEV antes de commit/PR
```

---

## 7. Armadilhas comuns (leia antes do primeiro PR)

- **Banco errado no Prisma:** `pnpm db:deploy` = local (`khroma_db`). `pnpm db:deploy:remote` = remoto (`.env`). Não confunda os dois.
- **Permissão por papel:** nunca escreva `if (session.role === 'GESTOR')`. Use permissão atômica (`assertAuthorized(session, '...')`).
- **Dinheiro em `float`:** valores financeiros são sempre `Decimal(12,2)` no banco e tratados sem ponto flutuante binário.
- **Datas:** grave sempre em **UTC**; converta para `America/Sao_Paulo` apenas na apresentação.
- **Exclusão física:** use *soft delete* (`deletedAt`) / verbo `archive`. Exclusão física é só para anonimização LGPD.
- **Fontes externas:** o app usa fontes *self-hosted* (`@fontsource-variable/*`) com CSP `font-src 'self'`. Não reintroduza `next/font/google`.
- **Documentos jurídicos (`docs/juridico/`):** são minutas legais (R-38). **Não altere** sem revisão jurídica explícita.
- **Testes lineares e arquivos enxutos:** o ESLint aplica limites de tamanho e complexidade (regra R-03) e proíbe lógica condicional complexa dentro de testes. Se o lint falhar, divida o arquivo em vez de adicionar `eslint-disable`.
- **Deriva documental:** ao adicionar/mover arquivos citados em `docs/` ou nos Peanuts, rode `node scripts/docs-drift.mjs`.

---

## 8. Onde estão as pendências abertas

No momento da transição (commit base registrado em [`docs/README.md`](./README.md)):

1. **Fase F7 (go-live / produção):** pendente — status consolidado em [`ste-dev.md`](./ste-dev.md) §11 e [`TRD.md`](./TRD.md) §8.
2. **Pendência LGPD em `docs/juridico/`:** atualizar `CONTRATO_INTEGRADOR` e `ANEXO_OPERADOR_DADOS` para contemplar `INTEGRADOR_ASAAS` (conta Asaas própria do integrador e retenção de `Charge.totalAmount`/`AuditLog`), registrada em [`ste-dev.md`](./ste-dev.md) §8 (item 12).
3. **Hardening de produção e variáveis externas:** revisar checklist final em [`CHECKLIST_SEGURANCA.md`](./CHECKLIST_SEGURANCA.md) antes da virada.
