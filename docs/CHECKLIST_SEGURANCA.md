# Checklist de Segurança — KHROMA CRM
**15 Testes Obrigatórios de Segurança**  
Versão: 1.4 | Data: 2026-12-31 | Base: Commit `3c4cd3f` + `ste-dev.md` + OWASP Top 10 + LGPD

> **Adendo 2026-12-30 → 2026-12-31 (Sessão, Caches Globais, Sinal Processador & Hardening Gestor `f41–f43`):**
> - **Limites & Throttle de Sessão (`df0e7ca`, `c58aa2f`):** teto absoluto de **8 h** (`SESSION_ABSOLUTE_TTL_MS`), inatividade de **30 min** (`SESSION_TTL_MS`), throttle de renovação de **5 min** (`SESSION_REFRESH_THRESHOLD_MS`) em `session-store.ts`/`session-token.ts` e modo passivo (`getCachedPassiveSession` / `touchSession: false`) em `authenticate.ts`.
> - **Caches Globais Não-PII (`c58aa2f`):** `src/server/catalog-cache.ts` e `src/server/global-config-cache.ts` (`unstable_cache` 120s + `GLOBAL_CACHE_TAGS` / `revalidateTag`) executam após `assertAuthorized` e aceite legal, excluindo explicitamente `responsible_companies`, `product_company_links`, `product_participations` e `ddd_routes`.
> - **Isolamento `PROCESSADOR` & XEQMATE (`2ae8b04`, `29e57e3`):** `list_processor_signal_accounts` (`20261230225500`) e `list_processor_account_items_overview` (`20261230231000`) com `REVOKE ALL` de `anon`/`authenticated`, sem PII/valores; corte fail-closed em `DESATIVADO` e seed dedicado `pnpm db:seed:processor` (`SEED_PROCESSOR_*`).
> - **Hardening RLS & Privacidade B2B do `GESTOR` (`3c4cd3f` — `f41–f43`):** remoção das policies `FOR ALL` remanescentes (`organizations`, `equipment_inventories`, `integrator_asaas_accounts`, `comodato_charge_inventories`), trigger de coluna `guard_contract_items_gestor_update()`, checagem ao vivo de `organizations.manager_id` em comodato, `list_gestor_charge_health` sem filtro `UNICO` e sem valores monetários, omissão de `totalAmount` para `GESTOR` em `stock-tracking`, permissão `distribution:invoice:submit` e suíte `scripts/test-rls-gestor-hardening.mjs`.

> **Adendo 2026-12-25 → 2026-12-26 (CI gate, rate limit PostgreSQL, reporte de erro e fontes locais):**
> - **CI Gate (`.github/workflows/ci.yml`, `0b3697a`):** pipeline automatizado executando `pnpm db:generate`, `pnpm deps:check`, `pnpm audit:security` e `bash scripts/verificar.sh --trilha sistema` (que inclui `deadcode` como etapa interna).
> - **Rate limit persistente em PostgreSQL (`0b3697a`, `fff0cd5`):** tabela global `rate_limit_buckets` e função atômica `consume_rate_limit_bucket` (`20261225222500_rate_limit_buckets`); as chaves atuais são HMAC-SHA256 com `RATE_LIMIT_KEY_SECRET` (pseudonimizadas, não anônimas), com casts explícitos para Prisma em `src/server/rate-limit-pg.ts`.
> - **Reporte de erro Zero Imagem (`0b3697a`):** `src/app/global-error.tsx`, `ReportErrorButton` no cabeçalho (`painel-header.tsx` e `EstoquistaHeader.tsx`) e `submitErrorReportAction` com `sanitizeReportRoute` + `redactFields` recursivo em `src/lib/logger.ts`, gravando em `outbox_events` (`USER_ERROR_REPORT`).
> - **Fontes locais self-hosted (`4c6dc54`):** fontes variáveis hospedadas localmente (sem dependência externa em runtime), mantendo `font-src 'self'` estrito.

> **Adendo 2026-12-24 (hardening RLS, LGPD PII, webhooks e resiliência):**
> - **RLS least-privilege & funções SQL (`eee2b99`, `b94e7d2`, `1e3c354`, `8f7ee72`):** RLS em `ddd_routes`, substituição das policies `FOR ALL` legadas por least-privilege por comando (`20261224143000`, `20261224170000`), hardening de funções RLS/APIs/webhooks/route guards e verificação de role em leitura de comodato.
> - **Webhooks & acessibilidade (`78f5987`, `313a082`, `4276f52`):** row locks, guards de status e comparação em centavos nos webhooks; correção de lead cross-tenant (`403`); `useModalA11y` em 5 dialogs e tokens de modal sem `shadow-*`.
> - **LGPD — fim de PII em texto puro (`d50167d`, `b47b818`, `74889ab`):** leitores migrados para `documentEncrypted`, índices únicos parciais (`20261224160000`) e drop definitivo de `consumer_accounts.document` e `responsible_cpf` (`20261224180000`).
> - **Resiliência & erros (`d21d0d5`, `317f48e`):** throws genéricos convertidos para subclasses `AppError` semânticas no módulo `equipment`; rate limit mantido em memória com evicção FIFO (`MAX_BUCKETS = 1_000`).
> - **Pendência LGPD aberta (`docs/archive/plano-asaas-integrador.md:518`):** atualizar `CONTRATO_INTEGRADOR` e `ANEXO_OPERADOR_DADOS` em `docs/juridico/` com o papel da Khroma na integração técnica com a conta Asaas própria do integrador (`INTEGRADOR_ASAAS`) e retenção de `Charge.totalAmount`/`AuditLog`.

> **Adendo 2026-12-23 (hardening, RLS e pendência LGPD):**
> - **Hardening de endpoints & dependências (`9cfbe91`, `9a6e2d1`):** revisão de `/api/leads/ingest`, `/api/lookup/cep`, `/api/lookup/cnpj`, rate limit, segredos, upgrade para Vitest 4 e override `minimatch: ^11.0.8`.
> - **Bloqueio de indexação (`bb8d283`):** header `X-Robots-Tag` e `src/app/robots.ts`.
> - **RLS & funções SQL (`d0cec40`, `20261221100000`/`110000`, `20261220213500`):** ondas 1–2 de correções RLS financeiras/segurança, `FORCE RLS` nas tabelas de notificações e `list_gestor_charge_health` (sem vazar valores financeiros do integrador).

---

## Resumo Executivo

| # | Teste | Status | Evidência / Local | Responsável |
|---|-------|--------|-------------------|-------------|
| 1 | **Missing RLS** | ✅ PASS | RLS forçada em todas as tabelas multi-tenant, caminhos RLS documentados em `ste-dev.md` §3.2, `FORCE ROW LEVEL SECURITY` | Tech Lead |
| 2 | **IDOR** | ✅ PASS | UUID v4 em todas rotas públicas, `assertAuthorized` atômico nas mutações/queries (com ramificações pontuais de shell/rota em `painel/layout.tsx` e `academy/suporte/page.tsx`) | Dev |
| 3 | **Prompt Injection** | ⚠️ N/A | Sem IA/LLM no produto (Zero Imagem, sem chat) | — |
| 4 | **Secrets Leakage** | ✅ PASS | `.env.example` limpo (sem duplicata/host real); logger com `redactFields` recursivo (`src/lib/logger.ts`) | DevOps |
| 5 | **Public Storage** | ✅ PASS | Sem bucket público; Zero Imagem (não armazena mídia); uploads fora de escopo | Dev |
| 6 | **Hardcoded Credentials** | ✅ PASS | Zero credenciais no código; `prisma/seed.ts` usa env; senhas geradas runtime | Dev |
| 7 | **Authentication Bypass** | ✅ PASS | Sessão validada em `src/app/painel/layout.tsx` (`getCachedSession()`); `AUTH` scope restrito; lockout 5×/15min | Dev |
| 8 | **Supply Chain Attack** | ✅ ACTIVE | `.github/workflows/ci.yml` executa `pnpm db:generate`, `pnpm deps:check`, `pnpm audit:security` e `bash scripts/verificar.sh --trilha sistema` | CI/CD |
| 9 | **Rate Limit** | ✅ ACTIVE | PostgreSQL atômico compartilhado (`rate_limit_buckets`) em login, leads, reporte de erro, webhooks, entitlement e lookups; fail-closed (`503`) se o armazenamento falhar | DevOps |
| 10 | **Middleware Bypass** | ✅ PASS | `src/middleware.ts` roda em Edge; CORS allowlist; headers CSP/HSTS; rejeita escrita `Origin` não listada | Dev |
| 11 | **Unauthenticated API** | ✅ PASS | Todas `/api/*` e Server Actions exigem `assertAuthorized`; `/api/leads/ingest` usa segredo + rate limit; `/api/webhooks/asaas` (e `/api/webhooks/asaas/[slug]`) valida HMAC | Dev |
| 12 | **Cache Auth Bypass** | ✅ PASS | `no-store` em dados sensíveis; `revalidatePath('layout')` + tags; sem cache de sessão/permissão | Dev |
| 13 | **Permissive RLS** | ✅ PASS | Policies restritivas por caminho; `NULLIF(current_setting(...), '')::uuid` nega silenciosamente contexto vazio | Tech Lead |
| 14 | **DDoS** | ⚠️ MITIGATED | Rate limit PostgreSQL compartilhado nas rotas críticas; não substitui WAF/mitigação volumétrica, ainda pendentes de validação operacional | DevOps |
| 15 | **Unvalidated Hallucination** | ⚠️ N/A | Sem IA generativa no produto | — |

---

## Detalhamento dos 15 Testes

---

### 1. Missing RLS (Row Level Security Ausente)

**Objetivo:** Garantir que **todas** tabelas de negócio tenham RLS habilitada e forçada.

**Critério de Aceite:**
- [x] `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` em todas as tabelas multi-tenant (incluindo `20261122223700`, `20261230090000_role_scoped_rls`, `20261230100000` e `20261231100000_f41_gestor_rls_hardening` com eliminação das policies `FOR ALL` remanescentes e trigger `guard_contract_items_gestor_update`)
- [x] Policies nos **caminhos RLS** documentados (`ste-dev.md` §3.2), incluindo `PROCESSADOR`, `ESTOQUISTA`, `COORDENADOR` e hardening `f41–f43`:
  1. Tenant (`organization_id = current_organization_id`)
  2. Carteira Gestor (`manager_id = current_actor_id` + scope `GESTOR`)
  3. Carteira Integrador (`integrator_id = current_actor_id` + scope `INTEGRADOR`)
  4. Global SUPORTE (`scope = 'SUPORTE'`)
  5. Catálogo SUPORTE (escrita só SUPORTE; `products` SELECT parceiros `config:read`)
  6. SYSTEM (`scope = 'SYSTEM'` — webhook Asaas, jobs)
  7. Extrato Gestor Distribuição (`actor_org_id = current_organization_id`)
- [x] Tabelas append-only (`audit_logs`, `consent_records`, `acceptances`, `minor_authorizations`, `asaas_events`, `operational_fee_entries`, `lead_events`) com `REVOKE UPDATE, DELETE FROM PUBLIC`

**Teste Automatizado:**
```sql
-- Verificar RLS habilitada
SELECT schemaname, tablename, rowsecurity, forcerowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename NOT IN ('_prisma_migrations', 'spatial_ref_sys')
  AND rowsecurity = false;  -- Deve retornar 0 linhas

-- Verificar FORCE RLS
SELECT schemaname, tablename, forcerowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND forcerowsecurity = false;  -- Deve retornar 0 linhas (exceto tabelas sistema)
```

**Evidência:** `prisma/migrations/20261122223700_f8_lgpd_audit_and_soft_delete/migration.sql` + `src/server/tenant-transaction.ts`

---

### 2. IDOR (Insecure Direct Object Reference)

**Objetivo:** Impedir acesso a recursos alheios manipulando IDs na URL/body.

**Critério de Aceite:**
- [x] **UUID v4** em todas entidades expostas (`@default(uuid()) @db.Uuid`) — não sequencial, não enumerável (R-39)
- [x] **Nenhuma rota** usa ID numérico ou previsível
- [x] `assertAuthorized(ctx, 'perm:action')` **antes** de qualquer query/mutação
- [x] Permissões **atômicas** (`contract:read`, `billing:read`, `lead:read`) — nunca `role === 'GESTOR'`
- [x] RLS é **segunda camada** — mesmo se auth falhar, banco nega
- [x] `executeTenantTransaction` injeta contexto (`current_organization_id`, `current_actor_id`, `current_scope`) — **nunca** aceita do cliente

**Teste Manual (Pen Test):**
```bash
# 1. Login como Integrador A
# 2. Capturar request GET /api/contract-items?id=uuid-do-integrador-B
# 3. Tentar acessar → Deve retornar 403/404 (RLS nega)
# 4. Tentar POST /api/charges com consumerAccountId do Integrador B → 403
# 5. Tentar PUT /api/organizations/id-do-gestor → 403 (organization:update só SUPORTE/Gestor próprio)
```

**Evidência:** `src/server/authorize.ts`, `src/server/permissions.ts`, `src/server/tenant-transaction.ts`

---

### 3. Prompt Injection

**Objetivo:** Prevenir injeção de prompts em sistemas de IA/LLM.

**Status:** ⚠️ **NÃO APLICÁVEL**

**Justificativa:**
- Produto **não possui** IA generativa, chatbots, LLMs ou processamento de linguagem natural
- **Zero Imagem** (Aditivo A.2) — sem processamento de imagem/vídeo
- `OperationalSignal.payload` rejeita campos `url`, `frame`, `imageData`, `videoData` (validação Zod estrita)
- Futuro: se houver IA, implementar `system prompt` fixo + sanitização entrada + output validation

---

### 4. Secrets Leakage (Vazamento de Segredos)

**Objetivo:** Garantir que nenhum segredo (chaves, tokens, senhas) vaze em logs, código, build, erro.

**Critério de Aceite:**
- [x] `.env.example` contém **apenas nomes** de variáveis — zero valores reais
- [x] Segredos em produção: **Vercel Environment Variables** (encrypted at rest)
  - `DATABASE_URL`, `DIRECT_URL`
  - `ENCRYPTION_KEY` (AES-256-GCM — **nunca rotacionar sem migração**)
  - `JWT_SECRET` (session token)
  - `ASAAS_API_KEY`, `ASAAS_WEBHOOK_SECRET`
  - `CORS_ALLOWED_ORIGINS`
- [x] **Logger redage automaticamente** (`src/lib/logger.ts` + `src/lib/mask.ts`):
  ```typescript
  // Campos mascarados em TODO log:
  maskDocument(doc)     // CNPJ/CPF → "12.345.678/****-90"
  maskEmail(email)      // "us***@domain.com"
  maskCpf(cpf)          // "***.***.***-**"
  maskToken(token)      // "sk_live_****"
  ```
- [x] `passwordHash`, `mfaSecretEncrypted`, `tokenHash` **nunca serializados em DTOs**
- [x] `AuditLog.before/after` **não inclui** campos `restricted` (senha, MFA, token)
- [x] Error envelope **não expõe** stack trace/internal details em produção
- [x] `pnpm audit:security` no CI (`audit --audit-level=high`)

**Teste Automatizado:**
```bash
# 1. Grep por segredos no código
rg -i "(password|secret|key|token).*=.*[a-zA-Z0-9]{20,}" --type=ts --type=js src/
# Deve retornar 0 resultados (exceto .env.example)

# 2. Verificar logger não vaza campos sensíveis
pnpm test -- --run src/lib/logger.test.ts

# 3. Build production → inspecionar bundle por chaves
pnpm build && rg "ASAAS_API_KEY|ENCRYPTION_KEY" .next/
```

---

### 5. Public Storage (Armazenamento Público Exposto)

**Objetivo:** Verificar se não há buckets, blobs ou arquivos acessíveis publicamente.

**Critério de Aceite:**
- [x] **Zero Imagem** — produto **não aceita upload** de imagens, vídeos, documentos
- [x] `OperationalSignal.payload` **rejeita** `url`, `frame`, `thumbnail`, `imageData`, `videoData` (teste de contrato obrigatório)
- [x] Sem integração com S3, GCS, Azure Blob, Cloudinary, Uploadcare
- [x] `/public` do Next.js contém apenas `favicon.ico`, `robots.txt`, `manifest.json` (estáticos, não sensíveis)
- [x] Relatórios exportados (CSV/XLSX) gerados **on-demand** via Server Action → stream direto para download (não persistem)

**Teste:**
```bash
# 1. Tentar POST multipart/form-data em qualquer endpoint → 400 (schema Zod rejeita)
# 2. Verificar next.config.ts — sem config de image domains remotos
# 3. Verificar prisma/schema.prisma — sem campos `fileUrl`, `imageUrl`, `attachmentUrl`
```

---

### 6. Hardcoded Credentials (Credenciais Hardcoded)

**Objetivo:** Garantir ausência de credenciais fixas no código fonte.

**Critério de Aceite:**
- [x] **Zero** `password`, `apiKey`, `secret`, `token` literais em `.ts`, `.js`, `.json`, `.sql`, `.md`
- [x] `prisma/seed.ts` usa `SEED_SUPPORT_EMAIL`/`SEED_SUPPORT_PASSWORD` e `scripts/seed-processor.ts` (`pnpm db:seed:processor`) usa `SEED_PROCESSOR_*` de `.env.example` (sem literal no código)
- [x] Senha inicial **gerada pelo sistema** (D-31) — `generatePassword()` em `src/server/password.ts` — exibida 1x no cadastro
- [x] MFA secret gerado runtime (`speakeasy`/`otplib` futuro) — não no seed
- [x] Asaas credentials criptografadas em `integrator_asaas_accounts.apiKeyEncrypted` (AES-256-GCM)

**Teste Automatizado:**
```bash
# 1. TruffleHog / git-secrets no repo
# 2. rg -i "sk_live_|rk_live_|api_key.*=.*[a-z0-9]{32}" src/
# 3. Verificar seed.ts — sem senha literal
cat prisma/seed.ts | rg "khroma123|senha123|password123"  # Deve ser vazio
```

---

### 7. Authentication Bypass (Bypass de Autenticação)

**Objetivo:** Garantir que não existe caminho para acessar área autenticada sem credenciais válidas.

**Critério de Aceite:**
- [x] **Middleware** (`src/middleware.ts`) protege **todas** rotas `/painel/*`:
  - Valida cookie `__session` (HttpOnly, Secure, SameSite=Strict)
  - Chama `validateSession(tokenHash)` → verifica `revokedAt`, `expiresAt`, `user.status = ACTIVE`
  - Redireciona para `/entrar` se inválido/ausente
- [x] **Escopo `AUTH`** restrito: só acessa `users` (SELECT credencial+papel), `sessions` (ALL), `login_attempts` (ALL)
- [x] **Lockout:** 5 tentativas falhas em 15 min → `lockedUntil` + `failedLoginCount` (domínio puro testado)
- [x] **Logout** revoga no servidor (`revokedAt`) **antes** de limpar cookie (SB-05)
- [x] **MFA** para SUPORTE (schema pronto `mfaSecretEncrypted`, `mfaEnabled`; UI F2)
- [x] **Senha:** argon2id (memoryCost 19456, timeCost 2, parallelism 1) — `@node-rs/argon2`
- [x] **Session token:** opaco 32 bytes → SHA-256 no banco; inatividade 30 min (`SESSION_TTL_MS`), teto absoluto 8h (`SESSION_ABSOLUTE_TTL_MS`), throttle de renovação 5 min (`SESSION_REFRESH_THRESHOLD_MS`) e modo passivo (`getCachedPassiveSession` / `touchSession: false`)

**Teste Manual:**
```bash
# 1. Acessar /painel sem cookie → 307 /entrar
# 2. Cookie expirado/manipulado → 307 /entrar
# 3. Usuário SUSPENDED/DEPARTED/IN_CUSTODY → 403 (session-store.ts revalida status a cada request)
# 4. 6 tentativas login errado → lockout 15 min (LoginAttempt + failedLoginCount)
# 5. Logout → cookie limpo + revokedAt no banco → tentar reusar cookie → 401
```

**Evidência:** `src/middleware.ts`, `src/server/session-store.ts`, `src/server/authenticate.ts`, `src/server/session.ts`

---

### 8. Supply Chain Attack (Ataque à Cadeia de Suprimentos)

**Objetivo:** Mitigar riscos de dependências comprometidas.

**Critério de Aceite:**
- [x] `pnpm audit --audit-level=high` **obrigatório no CI** (`audit:security` script)
- [x] `knip` (dead code) no CI — remove dependências não usadas
- [x] `dependency-cruiser` no CI — arquitetura limpa, sem imports circulares, camadas respeitadas
- [x] `pnpm` com `packageManager` fixo (`pnpm@9.15.0`) + `pnpm-lock.yaml` versionado
- [x] `engines.node: ">=22.0.0"` — LTS ativo
- [x] Dependências **apenas** `dependencies` (runtime) e `devDependencies` (build/test) — sem `optionalDependencies` suspeitas
- [x] **Audit assinado:** `pnpm audit --json > audit-report.json` em artefacto CI

**Monitoramento Contínuo:**
- [ ] **Dependabot/Renovate** configurado para PRs automáticos de segurança
- [ ] **SBOM** (Software Bill of Materials) gerado no build (`@cyclonedx/bom` ou `syft`)
- [ ] **Verificação de assinatura** pacotes (npm provenance) — quando disponível

**Evidência:** `package.json` scripts, `.github/workflows/ci.yml`, `dependency-cruiser.cjs`

---

### 9. Rate Limit (Limite de Taxa)

**Objetivo:** Proteger contra brute force, enumeração, DoS em APIs.

**Status Atual:** ✅ **ACTIVE — PostgreSQL compartilhado nas rotas críticas; fail-closed se indisponível**

**Implementação Atual (`src/server/rate-limit-pg.ts` em produção):**
```typescript
// consume_rate_limit_bucket é atômico e compartilha contadores entre instâncias.
// Falha do PostgreSQL ou resultado inválido => RATE_LIMIT_UNAVAILABLE (503).
```

**Revisões pendentes para Produção:**
- [x] **Rate limiter PostgreSQL compartilhado** para fluxos críticos; `src/server/rate-limit.ts` permanece como utilitário local/teste.
- [ ] Rate limit por **IP + User Agent** (não só IP — IPv6 / NAT)
- [ ] Rate limit diferenciado por **endpoint** (`/api/leads/ingest` mais restritivo)
- [ ] **Headers padrão:** `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- [ ] **Bloqueio progressivo:** 429 → retry-after → ban temporário IP

**Teste:**
```bash
# 1. curl loop 15x /api/auth/login → 429 a partir da 11ª
# 2. Verificar header X-RateLimit-Remaining decrescendo
# 3. Esperar 60s → limite resetado
# 4. Evicção FIFO automática evita crescimento ilimitado acima de MAX_BUCKETS (1_000)
```

---

### 10. Middleware Bypass (Bypass do Middleware)

**Objetivo:** Garantir que o middleware de autenticação/segurança não pode ser contornado.

**Critério de Aceite:**
- [x] `src/middleware.ts` roda em **Vercel Edge Runtime** — executa **antes** de qualquer Server Component/Action
- [x] **Matcher** cobre `/painel/:path*` + `/api/:path*` (exceto `/api/leads/ingest`, `/api/webhooks/asaas`, `/api/webhooks/asaas/[slug]`, `/entrar`, `/termos`, `/privacidade`)
- [x] **CORS Allowlist** (`CORS_ALLOWED_ORIGINS`) — middleware rejeita **escrita** (POST/PUT/DELETE/PATCH) com `Origin` não listada (SB-13)
- [x] **Security Headers** injetados no middleware:
  ```typescript
  headers() {
    return {
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
    }
  }
  ```
- [x] **Não há** `next.config.ts` `middleware: false` ou `experimental.middlewarePrefetch` que desative
- [x] Rotas públicas (`/entrar`, `/termos`, `/privacidade`, `/api/leads/ingest`, `/api/webhooks/asaas`, `/api/webhooks/asaas/[slug]`) **explicitamente** excluídas do matcher — não por falha

**Teste:**
```bash
# 1. curl -X POST /painel/integradores -H "Origin: https://evil.com" → 403 (CORS)
# 2. curl /painel/integradores (sem cookie) → 307 /entrar
# 3. curl /api/charges (sem cookie) → 307 /entrar
# 4. Verificar headers CSP/HSTS/X-Frame-Options na resposta
# 5. Tentar acessar /painel via next/link prefetch → middleware roda
```

---

### 11. Unauthenticated API (API Não Autenticada)

**Objetivo:** Garantir que **nenhum** endpoint de negócio aceita requisição sem autenticação/autorização.

**Critério de Aceite:**
- [x] **Todas** Server Actions (`src/app/**/actions/*.ts`) iniciam com:
  ```typescript
  const ctx = await getSessionContext()  // valida sessão + RLS context
  assertAuthorized(ctx, 'perm:action')   // permissão atômica
  ```
- [x] **Todas** API Routes (`src/app/api/**/route.ts`) usam `executeTenantTransaction` + `assertAuthorized`
- [x] **Exceções documentadas e seguras:**
  - `/api/leads/ingest` → **segredo HMAC** + rate limit estrito + schema Zod + 202 async
  - `/api/webhooks/asaas` (e `/api/webhooks/asaas/[slug]`) → **HMAC verification** + idempotência `event_id` + scope `SYSTEM`
  - `/entrar` (login) → escopo `AUTH` (válido)
- [x] **Nenhuma** rota `/api/*` retorna dados sem `assertAuthorized`
- [x] **Nenhuma** Server Action chamada diretamente do cliente sem validação

**Teste Automatizado:**
```bash
# Script: test-unauthenticated-api.sh
ENDPOINTS=(
  "/api/charges"
  "/api/contract-items"
  "/api/consumer-accounts"
  "/api/closing-reports"
  "/api/distribution-runs"
  "/api/equipment-inventories"
  "/api/leads"
  "/api/organizations"
  "/api/products"
  "/api/users"
)

for ep in "${ENDPOINTS[@]}"; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000$ep")
  if [[ "$code" != "307" && "$code" != "401" && "$code" != "403" ]]; then
    echo "FALHA: $ep retornou $code (esperado 307/401/403)"
  fi
done
```

---

### 12. Cache Auth Bypass (Bypass de Autenticação via Cache)

**Objetivo:** Prevenir que cache (CDN, Next.js, browser) sirva conteúdo autenticado para usuário errado.

**Critério de Aceite:**
- [x] **Dados sensíveis:** `Cache-Control: no-store` em APIs privadas (`/api/auth/*`, `/api/lookup/*`, `/api/v1/entitlements/verify`, `/api/webhooks/asaas*`) e `cache: 'no-store'` em dados autenticados; caches globais (`catalog-cache.ts` e `global-config-cache.ts`, `unstable_cache` 120s + `GLOBAL_CACHE_TAGS`) restritos a dados não-PII após `assertAuthorized`
- [x] **Revalidação:** `revalidatePath('layout')` + **tags** (`revalidateTag('contract-items')`) — não `revalidatePath('/painel')` (não limpa subpáginas, F10)
- [x] **Nenhum** `export const dynamic = 'force-static'` em rotas autenticadas
- [x] **Cookies:** `HttpOnly`, `Secure`, `SameSite=Strict` — **não** acessíveis via JS, não enviados em cross-site
- [x] **Vercel Edge Cache:** respeita `Cache-Control: private, no-store` para respostas autenticadas
- [x] **Service Worker / PWA:** não implementado ainda (F6) — quando vier, `navigateFallback` só para shell, não dados

**Teste:**
```bash
# 1. Login User A → acessar /painel/consumidores → inspecionar response headers
#    Cache-Control: private, no-store, must-revalidate
# 2. Logout → Login User B → mesmo URL → dados User B (não cached User A)
# 3. Abrir DevTools Application → Cache Storage → vazio para rotas /painel/*
# 4. Mutação (POST) → revalidateTag dispara → próxima GET dados frescos
```

---

### 13. Permissive RLS (RLS Permissiva Demais)

**Objetivo:** Garantir que policies RLS **negam por padrão** e só permitem o estritamente necessário.

**Critério de Aceite:**
- [x] **Todas** policies usam `NULLIF(current_setting('app.x', true), '')::uuid`:
  ```sql
  -- Exemplo: policy tenant
  USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  -- Se contexto vazio → NULL = UUID → FALSE (nega silenciosamente, não erro 500)
  ```
- [x] **Nenhuma** policy usa `true` ou `auth.uid()` sem restrição de escopo
- [x] **Escrita** (INSERT/UPDATE/DELETE) sempre mais restritiva que leitura
- [x] **Caminho 5 (Catálogo):** `products` — `SELECT` para `config:read` (parceiros autenticados); **INSERT/UPDATE/DELETE** só `scope = 'SUPORTE'`
- [x] **Caminho 6 (SYSTEM):** policies `*_system_all` — **apenas** tabelas necessárias (`charges`, `closing_reports`, `access_blocks`, `delinquency_policies` leitura); `audit_logs` **não** tem policy SYSTEM (só SUPORTE lê)
- [x] **Caminho 7 (Extrato Gestor):** `distribution_lines` — `SELECT` só `actor_org_id = current_organization_id`; `distribution_runs` via `EXISTS` subquery
- [x] **Append-only tables:** `REVOKE UPDATE, DELETE ON audit_logs, consent_records, acceptances, minor_authorizations, asaas_events, operational_fee_entries, lead_events FROM PUBLIC`

**Teste SQL (Executar como usuário não-SUPORTE):**
```sql
-- 1. Tentar INSERT em audit_logs → ERROR: permission denied
INSERT INTO audit_logs (action, entity_type) VALUES ('TEST', 'Test');

-- 2. Tentar UPDATE em operational_fee_entries → ERROR
UPDATE operational_fee_entries SET amount = 0 WHERE id = '...';

-- 3. Tentar SELECT em distribution_lines sem ser ator → 0 linhas (não erro)
SET LOCAL app.current_scope = 'GESTOR';
SET LOCAL app.current_organization_id = 'uuid-gestor-errado';
SELECT * FROM distribution_lines;  -- Deve retornar 0 linhas

-- 4. Contexto vazio → nega silenciosamente
RESET app.current_organization_id;
SELECT * FROM consumer_accounts;  -- 0 linhas (não erro cast)
```

---

### 14. DDoS (Negação de Serviço Distribuída)

**Objetivo:** Mitigar ataques de volume que derrubem a aplicação.

**Status Atual:** ⚠️ **MITIGATED — Camadas parciais**

**Camadas Implementadas:**
- [x] **Vercel Edge Network** — WAF básico, rate limit por IP nativo, absorve volumetric attacks
- [x] **Rate Limit distribuído** — janelas de 10/min e 100/min em PostgreSQL nos fluxos críticos; falha central retorna `503`
- [x] **Next.js** — body parser limit padrão (1MB), timeout 60s serverless
- [x] **PostgreSQL** — `statement_timeout` + `idle_in_transaction_session_timeout` (configurar no managed DB)
- [x] **Prisma** — connection pool (PgBouncer via `DATABASE_URL` pooler)

**Gaps para Produção:**
- [x] **Rate limiter PostgreSQL fail-closed** (`src/server/rate-limit-pg.ts`, SB-14) — persistência atômica nas rotas críticas (login, leads, reporte de erro, webhooks, entitlement e lookups); memória usada apenas localmente/em testes
- [ ] **WAF gerenciado** (Cloudflare/AWS Shield/Vercel Firewall) — regras OWASP Top 10, geo-blocking se necessário
- [ ] **Timeouts agressivos:** `statement_timeout = 5s`, `idle_in_transaction_session_timeout = 10s` no PG
- [ ] **Connection pooling** configurado (PgBouncer `max_client_conn`, `default_pool_size`)
- [ ] **Monitoring:** Alertas `p95 latency > 2s`, `error rate > 5%`, `active connections > 80% pool`
- [ ] **Runbook DDoS:** Contato Vercel/Neon, ativação WAF, escala manual

---

### 15. Unvalidated Hallucination (Alucinação Não Validada)

**Objetivo:** Prevenir que saídas de IA generativa não validadas cheguem ao usuário/sistema.

**Status:** ⚠️ **NÃO APLICÁVEL**

**Justificativa:**
- Produto **não utiliza** LLMs, IA generativa, RAG, agentes autônomos ou síntese de texto
- Fluxos são **determinísticos**: validação Zod → regras de negócio → persistência → resposta tipada
- `OperationalSignal` — apenas ingestão de estado lógico (schema fixo, validação borda)
- **Se no futuro houver IA:** implementar:
  - `system prompt` fixo + versionado
  - Input sanitization (allowlist campos)
  - Output validation (schema Zod + regras negócio)
  - Human-in-the-loop para ações críticas
  - Auditoria completa (prompt + response + decisão)

---

## Matriz de Responsabilidades

| Teste | Dev | Tech Lead | DevOps | Jurídico/LGPD | Frequência |
|-------|-----|-----------|--------|---------------|------------|
| 1. Missing RLS | ✅ | ✅ (review) | — | — | Cada migração |
| 2. IDOR | ✅ | ✅ (pen test) | — | — | Cada PR + trimestral |
| 3. Prompt Injection | — | — | — | — | N/A |
| 4. Secrets Leakage | ✅ | — | ✅ (Vercel) | — | Cada deploy + rotatividade |
| 5. Public Storage | ✅ | — | — | — | Cada feature upload |
| 6. Hardcoded Credentials | ✅ | — | — | — | CI (trufflehog) |
| 7. Auth Bypass | ✅ | ✅ | — | — | Cada PR + pen test semestral |
| 8. Supply Chain | — | ✅ | ✅ (CI) | — | CI + semanal (dependabot) |
| 9. Rate Limit | ✅ | — | ✅ (PostgreSQL compartilhado, fail-closed) | — | Load test pré-Prod |
| 10. Middleware Bypass | ✅ | ✅ | — | — | Cada alteração middleware |
| 11. Unauthenticated API | ✅ | ✅ (script) | — | — | CI (script automatizado) |
| 12. Cache Auth Bypass | ✅ | — | — | — | Cada feature cache |
| 13. Permissive RLS | ✅ | ✅ (SQL test) | — | — | Cada migração RLS |
| 14. DDoS | — | ✅ | ✅ (WAF) | — | Trimestral + pré-Prod |
| 15. Unvalidated Hallucination | — | — | — | — | N/A |

---

## Evidências de Conformidade (Artefatos)

| Artefato | Local | Atualização |
|----------|-------|-------------|
| `scripts/verificar.sh` | Raiz | Cada commit |
| `pnpm audit:security` CI | `.github/workflows/ci.yml` | Cada PR |
| `dependency-cruiser.cjs` | Raiz | Cada PR |
| `knip` config | `package.json` | Cada PR |
| Testes RLS SQL | `prisma/migrations/*/migration.sql` | Cada migração |
| Logger + Mask tests | `src/lib/logger.test.ts`, `mask.test.ts` | Cada alteração |
| Middleware tests | `src/middleware.test.ts` | Cada alteração |
| Rate limit tests | `src/server/rate-limit.test.ts` | Cada alteração |
| Pen test report | `docs/security/pen-test-YYYY-MM-DD.md` | Semestral |
| Runbook DDoS | `docs/runbook-ddos.md` | Pré-Prod |
| Runbook ANPD | `docs/runbook-anpd.md` | F7 |

---

## Critério de "Pronto para Produção"

**Todos os 15 testes devem estar ✅ PASS ou ⚠️ MITIGATED com plano documentado.**

| Teste | Status Mínimo Para Prod |
|-------|------------------------|
| 1. Missing RLS | ✅ PASS |
| 2. IDOR | ✅ PASS |
| 3. Prompt Injection | N/A |
| 4. Secrets Leakage | ✅ PASS |
| 5. Public Storage | ✅ PASS |
| 6. Hardcoded Credentials | ✅ PASS |
| 7. Auth Bypass | ✅ PASS |
| 8. Supply Chain | ✅ PASS (CI verde + dependabot) |
| 9. Rate Limit | ✅ **PostgreSQL compartilhado (`rate_limit_buckets`), fail-closed em rotas críticas** |
| 10. Middleware Bypass | ✅ PASS |
| 11. Unauthenticated API | ✅ PASS |
| 12. Cache Auth Bypass | ✅ PASS |
| 13. Permissive RLS | ✅ PASS |
| 14. DDoS | ⚠️ **WAF gerenciado ativo + runbook** |
| 15. Unvalidated Hallucination | N/A |

---

**Fim do Checklist v1.3**  
**Próxima revisão:** Pré-deploy Staging (validar WAF) e Pré-Prod (runbook DDoS/ANPD).