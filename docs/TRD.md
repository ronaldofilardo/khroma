# TRD — KHROMA CRM
**Documento de Requisitos Técnicos**  
Versão: 1.4 | Data: 2026-12-31 | Contagens e commit base: ver [README.md](./README.md) (fonte única) + `ste-dev.md` + `docs/archive/escopo-consolidado-khroma-crm.md`

> **Atualizações técnicas 2026-12-27 → 2026-12-31 (`bf098ee` → `3c4cd3f`):** Visão Executiva SUPORTE (`/painel/financeiro-executivo`), `DistributionInvoice` por período/fornecedor/gestor (`/painel/apuracao` e `/painel/extrato`), `FlowStepsStrip`, papel `PROCESSADOR` (`/painel/processador` + `scripts/seed-processor.ts` + hardening de sinal XEQMATE), menu `Setup` (`/painel/configuracoes` + aba Usuários), limites de sessão (`SESSION_ABSOLUTE_TTL_MS = 8h`, throttle `SESSION_REFRESH_THRESHOLD_MS = 5 min`, `getCachedPassiveSession`), caches globais não-PII (`catalog-cache.ts` e `global-config-cache.ts`, TTL `120s` com `revalidateTag`), índices de auditoria/outbox (`20261231000000`) e hardening B2B/RLS do Gestor (`f41–f43`, `scripts/test-rls-gestor-hardening.mjs`).

> **Atualizações técnicas recentes (2026-12-19 → 2026-12-24):** Vercel `gru1` com Fluid Compute, pooler PgBouncer (`connection_limit=5&pool_timeout=10`), Vitest 4, cobertura global ≥ 80% (`07b85d0`), `minimatch` override `^11.0.8`, bloqueio de indexação (`X-Robots-Tag` + `src/app/robots.ts`), pushdown CTE em `stock-tracking-*` e `equipment-map-repository.ts`, `loadIntegratorEquipmentPageData` consolidado (2→1 tx tenant), índices `20261223120000_stock_performance_indexes` + 8 migrations de 2026-12-24 (RLS `ddd_routes`/least-privilege, 3 FKs `Restrict` + 25 índices, índices únicos parciais, drop PII plaintext de `consumer_accounts` e índice parcial `outbox_events_xeqmate_created_at_idx`), `pnpm deps:check` com 0 violações/0 ciclos (`9afb4c1`), remoção de `@prisma/client` do domínio e da UI (`e5ae2f5`, `df0e4cd`, `fd75425`), `AppError` semântico em `equipment` (`d21d0d5`, `317f48e`), otimizações de listas (`f263433`), paginação server-side em `/painel/integradores` (`5966f60`) e build fix `67f5f9c`. Detalhes em [`archive/changelog-entregas.md`](./archive/changelog-entregas.md) §8.19–8.24.

> **Atualizações técnicas 2026-12-25 → 2026-12-26 (`49517d1` → `6c58b74`):** skeletons + `/api/vitals` + `AbortController` em lookups de CEP/CNPJ (`49517d1`), limpeza de 77 tipos exportados sem uso externo (`790406a`), otimização de carregamento em rotas/modais/bootstrap do painel (`a7a556c`), CI gate `.github/workflows/ci.yml` + `rate_limit_buckets` / `consume_rate_limit_bucket` + `ReportErrorButton` / `global-error.tsx` + `redactFields` (`0b3697a`, `fff0cd5`), Turbopack + `tsconfig.build.json` + fontes variáveis locais self-hosted (`4c6dc54`) e **Visão Consolidada** como aba padrão em `/painel/distribuicao` e `/painel/equipamentos` (`6c58b74`).

---

## 1. Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              KHROMA CRM                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐    ┌──────────────────────────────────────────────────┐  │
│  │   WEB APP    │───▶│                    BACKEND API                   │  │
│  │  (Next.js 15)│    │  (Next.js App Router - Server Components/Actions)│  │
│  │  React 19    │    │                                                 │  │
│  └──────────────┘    └──────────────────────────────────────────────────┘  │
│         │                              │                                    │
│         │                              ▼                                    │
│         │                    ┌──────────────────┐                          │
│         │                    │   PRISMA ORM     │                          │
│         │                    │   (PostgreSQL 16)│                          │
│         │                    └────────┬─────────┘                          │
│         │                             │                                     │
│         ▼                             ▼                                     │
│  ┌──────────────┐            ┌──────────────────┐                          │
│  │  DESIGN      │            │  SERVIÇOS        │                          │
│  │  SYSTEM      │            │  EXTERNOS        │                          │
│  │  (Tailwind 4)│            │  • Asaas (gateway)                          │
│  │  Tokens prov.│            │  • E-mail (pendente Q-16)                   │
│  └──────────────┘            │  • OMNI, MARTES, MKT, LUX (Outbox)         │
│                              └──────────────────┘                          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Padrão:** Vertical Slice Architecture — cada módulo (`hierarchy`, `catalog`, `billing`, `licensing`, `access`, `leads`, `assets`, `distribution`, `service-desk`, `audit`, `signals`) atravessa Front → API → Back → RBAC → DB → RLS.

---

## 2. Web (Frontend)

### 2.1 Stack & Versões
| Componente | Tecnologia | Versão | Observação |
|------------|------------|--------|------------|
| Framework | Next.js | 15.5.0 | App Router, React 19, Server Components por padrão |
| Language | TypeScript | 5.9.0 | `strict: true`, `noUncheckedIndexedAccess` |
| Styling | Tailwind CSS | 4.1.0 | Tokens semânticos em `src/design-system/tokens/` |
| UI Primitives | shadcn/ui (adaptado) | — | Componentes em `src/design-system/` (Heading, Text, Label, Input, Button, Card, Table, Dialog, Select, Tabs, Tooltip, Toast) |
| Validação | Zod | 4.1.0 | Schemas em `src/lib/schemas/` + actions |
| Forms | React Hook Form + `@hookform/resolvers` | — | `useActionState` para Server Actions |
| State | React Context + Server State | — | Sem Redux/Zustand; Server Components + Actions |
| Auth UI | Custom | — | Login `/entrar`, senha gerada, troca obrigatória, MFA |
| Internacionalização | — | — | Apenas pt-BR (código em EN, UI/mensagens PT) |
| Acessibilidade | axe-core + eslint-plugin-jsx-a11y | — | WCAG 2.1 AA; testes no CI |

### 2.2 Estrutura de Rotas (App Router)
```
/                                    → Landing pública (marketing)
/entrar                              → Login (Server Action)
/painel                              → Dashboard autenticado (layout com sidebar)
  /painel/integradores               → CRUD Integradores (Gestor/SUPORTE)
  /painel/gestores                   → Gestores e detalhe /painel/gestores/integrador/[integratorId]?aba=financeiro-b2b
  /painel/equipe                     → Coordenadores (Gestor) e Funcionários (Integrador)
  /painel/consumidores               → Organizações consumidoras (Integrador)
  /painel/equipamentos               → Inventário, remessas, comodato (Integrador)
  /painel/financeiro                 → Cobranças, fechamentos e Asaas próprio (Integrador)
  /painel/financeiro-executivo       → Visão Executiva e simulador (SUPORTE)
  /painel/faturamento                → Faturamento (SUPORTE)
  /painel/apuracao                   → Apuração, DistributionRun/Lines e DistributionInvoice (SUPORTE)
  /painel/extrato                    → Extrato B2B & Repasse + NF de repasse (Gestor)
  /painel/saude-financeira           → Saúde Financeira da carteira sem receita B2C (Gestor)
  /painel/distribuicao               → Estoque central/distribuidor ou leitura de carteira (Gestor) e /scanner (Estoquista)
  /painel/leads                      → Caixa entrada, triagem, atribuição (SUPORTE) e /painel/meus-leads
  /painel/configuracoes              → Setup: Catálogo, SPE, participações, preços, prazos, geo e Usuários (SUPORTE)
  /painel/processador                → Simulador de sinal XEQMATE sem PII (PROCESSADOR)
  /painel/simulador                  → Simulador de sinal XEQMATE (SUPORTE)
  /painel/auditoria                  → AuditLog paginado/filtrável (SUPORTE)
/termos                              → LegalDocumentVersion VIGENTE (público)
/privacidade                         → LegalDocumentVersion VIGENTE (público)
/api/leads/ingest                    → Ingestão lead (segredo, rate limit, Zod)
/api/webhooks/asaas                  → Webhook Asaas operadora e /[slug] para integrador (HMAC, idempotência)
/api/v1/entitlements/verify          → Verificação de entitlement XEQMATE (HMAC + fail-closed)
```

### 2.3 Padrões de Código (Frontend)
- **Server Components por default** — Client Components só para interatividade (`"use client"`)
- **Server Actions** para mutações (`useActionState`, `formAction`)
- **DTOs tipados** — Nunca passa modelo Prisma direto para UI; `src/lib/dtos/`
- **Permissões na UI** — `checkPermission(perm)` deriva menus/botões; nunca `role === 'x'`
- **Erro/Sucesso** — `error.tsx` global + `useActionState` retorna `{ success, data } | { success, error: { code, message } }`
- **Loading** — `Suspense` boundaries + `loading.tsx` por rota
- **Máscara/Redação** — `maskDocument()`, `maskEmail()`, `maskCpf()` em toda exibição

### 2.4 Design System (Provisório)
- **Tokens:** `tokens.css` (cores, espaçamento, tipografia, sombras, raios, transições)
- **Componentes base:** `Heading`, `Text`, `Label`, `Input`, `Button`, `Card`, `Table`, `Dialog`, `Select`, `Tabs`, `Tooltip`, `Toast`, `Badge`, `Avatar`, `DropdownMenu`, `NavigationMenu`
- **Padrão:** Semântico (`--color-primary`, `--color-destructive`, `--radius-md`) — troca de valores quando marca chegar (D1)
- **Dark mode:** Preparado (CSS variables), não implementado ainda

### 2.5 Performance Web
- **Bundle:** Next.js otimiza automaticamente; `next build` analisa
- **Imagens:** `next/image` (não usado ainda — Zero Imagem)
- **Fonts:** fontes variáveis locais self-hosted (`4c6dc54`), sem dependência externa em runtime (compatível com CSP `font-src 'self'`)
- **Cache:** `unstable_cache` com TTL `120s` e invalidação por tag (`GLOBAL_CACHE_TAGS` / `invalidateGlobalCacheTag`) em `src/server/catalog-cache.ts` (`CATALOG_REVALIDATE_SECONDS = 120`) e `src/server/global-config-cache.ts` (`DEFAULT_REVALIDATE_SECONDS = 120`) apenas para dados globais não-PII; `Cache-Control: no-store` em dados sensíveis e APIs privadas.
- **Streaming:** `Suspense` em listas paginadas pesadas

---

## 3. Mobile

### 3.1 Estratégia Atual
| Aspecto | Decisão |
|---------|---------|
| **App nativo** | ❌ Fora de escopo (MVP = Web Responsivo) |
| **PWA** | ⏳ Planejado Fase 6 (offline-first para recepção/campo) |
| **Responsividade** | ✅ Tailwind breakpoints (`sm:`, `md:`, `lg:`, `xl:`) — mobile-first |
| **Touch targets** | ✅ Mínimo 44×44px (design system) |
| **Scanner código de barras** | ✅ Hooks `use-barcode-scanner.ts`, `use-scanner-audio.ts` (Web Barcode API + fallback áudio) |
| **Geolocalização** | ✅ `ContractItem.latitude/longitude/accuracyMeters` (instalação equipamento) |
| **Câmera** | ❌ Zero Imagem — não captura foto/vídeo |

### 3.2 Requisitos Futuro (PWA - Fase 6)
- `next-pwa` ou `workbox` — cache shell + API `GET` críticas
- Background sync para `EquipmentRequest` offline
- Push notifications (inadimplência, leads) — depende provedor e-mail (Q-16)
- Instalável (`manifest.json`, `apple-touch-icon`)

---

## 4. Backend (API + Lógica de Negócio)

### 4.1 Arquitetura de Serviços
```
src/modules/
├── hierarchy/server/      # Gestor, Integrador, Funcionário, Custódia, Transferência
├── leads/server/          # Ingestão, triagem, atribuição, conversão
├── catalog/server/        # Product, Company, Link, Participation, Price, Policy, Parameter
├── contracts/server/      # ConsumerAccount, ContractItem, EquipmentKit
├── assets/server/         # Organization, Unit, PersonPhysical, Equipment, Compatibility
├── licensing/server/      # License, LicenseItem, Scope, Balance, UserSeat, EffectiveAccess
├── billing/server/        # Charge, ChargeItem, AsaasWebhook, ClosingReport, FeeEntry, Faturable
├── access/server/         # EffectiveAccess (7 condições), concorrência
├── distribution/server/   # DistributionRun, DistributionLine, reconciliação
├── service-desk/server/   # Ticket, IntegratorReplacement, PortfolioTransfer
├── audit/server/          # AuditLog, relatórios conformidade, exportação segura
└── signals/server/        # OperationalSignal (schema + validação Zero Imagem)
```

### 4.2 Padrões de Implementação (Back)
| Regra | Implementação |
|-------|---------------|
| **Um arquivo = um papel/sub-domínio** | Máx ~410 linhas; decomposição 2026-11-22 (R-03) |
| **Server Actions = API** | `src/app/**/actions/*.ts` — validação Zod + `assertAuthorized` + `executeTenantTransaction` |
| **Kernel transversal** | `src/server/audit.ts` (`recordAudit`), `src/server/persistence-errors.ts` (`isUniqueConstraintError`) |
| **Contexto de transação** | `executeTenantTransaction(ctx, fn)` injeta `app.current_organization_id`, `app.current_actor_id`, `app.current_scope` via `set_config(..., true)` |
| **RLS forçada** | Toda tabela negócio: `ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY`, policies nos caminhos RLS (`ste-dev.md` §3.2) |
| **Autorização** | `assertAuthorized(ctx, 'perm:action')` — permissão atômica, nunca `role` |
| **Auditoria** | `recordAudit(actorId, action, entityType, entityId, before, after, correlationId)` em **toda** escrita |
| **Soft delete** | `deletedAt` + `archive` action; `DELETE` físico só anonimização aprovada |
| **Dinheiro** | `Decimal(12,2)` no Prisma + `Prisma.Decimal` no código; **nunca `float`** |
| **Datas** | UTC no banco (`Timestamptz`); conversão `America/Sao_Paulo` só na apresentação |
| **Erros** | Envelope `{ success: false, error: { code, message } }` — códigos estáveis (`CONFLICT`, `NOT_FOUND`, `UNAUTHORIZED`, `VALIDATION_ERROR`, `RATE_LIMITED`, `RATE_LIMIT_UNAVAILABLE`, `INTERNAL`) |
| **Rate Limit** | PostgreSQL compartilhado (`rate_limit_buckets` / `consume_rate_limit_bucket`) nas rotas críticas; fail-closed (`503`) quando indisponível (SB-14) |
| **Idempotência** | `AsaasEvent.eventId` único; `OutboxEvent` + HMAC + retry exponencial + dead-letter |

### 4.3 Módulos Críticos & Regras

#### 4.3.1 Autenticação & Sessão (`src/server/`)
| Arquivo | Responsabilidade |
|---------|------------------|
| `authenticate.ts` | Valida credencial, `getCachedSession`, `getCachedPassiveSession` (`touchSession: false`), `tryAuthenticateRequest` |
| `session.ts` | `createSession`, `validateSession`, `revokeSession`, `revokeAllUserSessions` |
| `session-token.ts` | Token opaco 32 bytes → SHA-256 no banco; `SESSION_TTL_MS` (30 min), `SESSION_ABSOLUTE_TTL_MS` (8h), `SESSION_REFRESH_THRESHOLD_MS` (5 min) |
| `session-store.ts` | `findSessionByTokenHash(tokenHash, options?: FindSessionOptions)`: revalida `User.status = ACTIVE`, aplica teto absoluto de 8h e throttle de 5 min na renovação |
| `password.ts` | `hashPassword` (argon2id), `verifyPassword`, `generatePassword` (D-31) |
| `authorize.ts` | `assertAuthorized`, `checkPermission`, matriz de permissões por papel |
| `catalog-cache.ts` / `global-config-cache.ts` | Caches globais não-PII (`unstable_cache` 120s + `revalidateTag`) via `executeSystemTransaction` após `assertAuthorized` |

#### 4.3.2 Cobrança Asaas & B2B (`src/modules/billing/server/`, `distribution`, `equipment`, `notifications`)
| Arquivo | Responsabilidade |
|---------|------------------|
| `consumer-charge-service.ts` | Emissão `Charge` (canal `ASAAS`/`OWN`), itens, taxa R$ 2,00, reemissão, cancelamento |
| `asaas-webhook-service.ts` | Verificação HMAC, idempotência `event_id`, processamento `PAYMENT_RECEIVED`/`PAYMENT_OVERDUE` |
| `closing-report-service.ts` | Gera `ClosingReport` (linhas LICENSE 1:1 + FEE), emite cobrança SUPORTE, data limite |
| `operational-fee-entry.ts` | `OperationalFeeEntry` append-only (`APURADA`/`ESTORNO`), nunca DELETE |
| `access-state.ts` / `comodato-overdue-sync.ts` | `AccessBlock` lazy evaluation (`CONTA`/`INTEGRADOR`), exclui `INTEGRADOR_ASAAS` do bloqueio consumidor, sincroniza comodatos vencidos |
| `gestor-financial-360-read.ts` / `gestor-integrator-b2b-read.ts` | Visão 360° e aba `financeiro-b2b` do Gestor sem expor receita B2C |
| `gestor-distribution-invoice-service.ts` | Envio e listagem de `DistributionInvoice` (NF de repasse do Gestor) |
| `processor-signal-read.ts` / `processor-signal-toggle-service.ts` | Leitura sem PII e toggle manual do `PROCESSADOR` (sinal XEQMATE) |
| `distributor-scope-guard.ts` / `stock-tracking-scope-sql.ts` | Guarda `assertDistributorGestorOrSupport` e escopo `managerOrgId` (inclui envios diretos `SUPORTE_CENTRAL`) |
| `deadline-sync-gestor-sla.ts` | Emissão proativa dos avisos do Gestor (1ª licença, comodato, equipamento e SLA de localização) |

#### 4.3.3 Licenciamento & Acesso (`src/modules/licensing/server/`, `src/modules/access/server/`)
- `LicensePrice` vigente obrigatório para licenciar
- Saldo = `contratado − ativo` (derivado, nunca persistido)
- `UserSeat` → **Direito de Uso** (UI); lock pessimista (`FOR UPDATE`) na quantidade
- **Acesso Efetivo** = 7 condições AND:
  1. Contrato vigente
  2. Licença ativa
  3. Item pago (`activationStatus = ATIVO`)
  4. Escopo compatível (unidade/equipamento)
  5. Equipamento habilitado
  6. Saldo disponível (> 0)
  7. Sem `AccessBlock` ativo

#### 4.3.4 Hierarquia & Custódia (`src/modules/hierarchy/server/`)
- `manager-create-service.ts` — SUPORTE cria Gestor (exclusivo)
- `integrator-create-service.ts` — SUPORTE ou Gestor cria Integrador + `ReceiptChannel` fixo
- `manager-update-service.ts` — Ciclo `ACTIVE` → `SUSPENDED` → `DEPARTED` → `IN_CUSTODY`
- `portfolio-transfer-service.ts` — Transferência carteira (lock + `AuditLog` before/after)
- `manager-assets-service.ts` / `manager-ddd-route-service.ts` — Gestor distribuidor

#### 4.3.5 Catálogo & Configuração SUPORTE (`src/modules/catalog/server/`)
- `product-service.ts` / `product-full-service.ts` — CRUD Product (hardware/serviço)
- `company-service.ts` — `ResponsibleCompany` (SPE), CNPJ criptografado + hash
- `product-link-service.ts` — `ProductCompanyLink` vigência + `repassAmount`
- `participation-service.ts` — `ProductParticipation` (ator, role, share%, status `RASCUNHO`/`APROVADA`)
- `license-price-service.ts` — `LicensePrice` 1:1 produto/valor/vigência
- `delinquency-policy-service.ts` — `DelinquencyPolicy` versionada (blockAfterDays, toleranceDays)
- `config-parameter-service.ts` — `ConfigParameter` + `ConfigParameterVersion` (pendências PDF)

### 4.4 Segurança Aplicação (Checklist SB)
| Item | Status | Implementação |
|------|--------|---------------|
| SB-01 MFA admin | ⏳ | Schema pronto (`mfaSecretEncrypted`, `mfaEnabled`); enrollment F2 |
| SB-02 Lockout | ✅ | 5 tentativas/15min (`LoginAttempt`), domínio puro testado |
| SB-03 Hash senha | ✅ | argon2id (memoryCost 19456, timeCost 2, parallelism 1) |
| SB-04 Sessão segura | ✅ | Cookie HttpOnly/Secure/SameSite=Strict, TTL 30min, token opaco |
| SB-05 Logout revoga | ✅ | `revokedAt` no servidor antes de limpar cookie |
| SB-06 RLS multitenant | ✅ | 7 políticas por caminho, `FORCE ROW LEVEL SECURITY` |
| SB-13 CORS | ✅ | Allowlist `CORS_ALLOWED_ORIGINS`; middleware rejeita escrita `Origin` não listada |
| SB-14 Rate limit | ✅ | PostgreSQL compartilhado e atômico em rotas críticas; fail-closed (`503`) se o banco/função falhar |
| SB-19 Audit trail | ✅ | `AuditLog` append-only, `before`/`after`, `correlationId`, `REVOKE UPDATE,DELETE` |
| SB-22 Segredos | ✅ | `.env.example` só nomes; nenhum literal no código |
| SB-24 SCA | ✅ | `pnpm audit --audit-level=high` no CI |

---

## 5. Banco de Dados

### 5.1 Especificação
| Item | Valor |
|------|-------|
| **SGBD** | PostgreSQL 16+ |
| **ORM** | Prisma 6.16.0 (`@prisma/client`, `prisma` CLI) |
| **Conexão** | `DATABASE_URL` (pooler transação) + `DIRECT_URL` (migrações) |
| **Charset** | UTF-8 |
| **Timezone** | UTC no banco (`Timestamptz(3)`); `America/Sao_Paulo` na aplicação |
| **UUID** | `uuid()` v4 nativo (`@db.Uuid`) — anti-IDOR (R-39) |
| **Dinheiro** | `Decimal(12,2)` — precisão financeira |
| **Soft Delete** | `deletedAt DateTime? @db.Timestamptz(3)` + índice |
| **Auditoria** | `AuditLog` + `ConsentRecord` + `Acceptance` + `OperationalFeeEntry` + `LeadEvent` + `AsaasEvent` — `REVOKE UPDATE, DELETE` |
| **RLS** | `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` em **todas** tabelas de negócio |
| **Índices** | Compostos por caminho de acesso (`organizationId`, `managerId`, `integratorId`, `actorOrgId`, `consumerAccountId`, `deletedAt`, `status`, `period`) |
| **Constraints** | `UNIQUE` onde necessário (email, documentHash, serialNumber, eventId, asaasChargeId, etc.) |

### 5.2 Modelo Entidade-Relacionamento (Principais)

```
Organization (1) ─────< (N) User
Organization (1) ─────< (N) ConsumerAccount
Organization (1) ─────< (N) EquipmentInventory (assignedOrg)
Organization (1) ─────< (N) EquipmentRequest (requesterOrg/targetOrg)
Organization (1) ─────< (N) Charge
Organization (1) ─────< (N) ClosingReport
Organization (1) ─────< (N) DistributionLine (actorOrgId)

User (1) ─────< (N) Session
User (1) ─────< (N) LoginAttempt

ConsumerAccount (1) ─────< (N) ContractItem
ConsumerAccount (1) ─────< (N) EquipmentKit
ConsumerAccount (1) ─────< (N) Charge

ContractItem (N) ─────< (1) Product
ContractItem (1) ─────< (N) ContractItem (parentItemId → childServices)
ContractItem (1) ─────< (1) EquipmentKit

Product (1) ─────< (N) ProductCompanyLink >───── (1) ResponsibleCompany
Product (1) ─────< (N) ProductParticipation
Product (1) ─────< (N) LicensePrice
Product (1) ─────< (N) EquipmentInventory
Product (1) ─────< (N) EquipmentBatch
Product (1) ─────< (N) EquipmentRequest

Charge (1) ─────< (N) ChargeItem
Charge (1) ─────< (N) OperationalFeeEntry
Charge (1) ───── (1) AsaasEvent (via asaasChargeId)

ClosingReport (1) ─────< (N) ClosingReportLine

DistributionRun (1) ─────< (N) DistributionLine

DddRoute (1) ─────< (N) Lead (via ddd → responsibleOrgId)

Lead (1) ─────< (N) LeadEvent

OutboxEvent → targetSystem: OMNI, MARTES, MKT, LUX
```

### 5.3 Migrações & Versionamento
- **Naming:** `YYYYMMDDHHMMSS_descriptive_name` (ex: `20261122223700_f8_lgpd_audit_and_soft_delete`)
- **Política:** Apenas aditivas (criam tabelas, enums, policies, índices); **nunca edita migração aplicada**
- **Rollback:** `prisma migrate resolve --rolled-back <migration_name>` + restore snapshot
- **Seed:** `prisma/seed.ts` idempotente (OPERADORA + SUPORTE inicial + catálogo base) e `scripts/seed-processor.ts` (`pnpm db:seed:processor` para usuário/org `PROCESSADOR` XEQMATE)
- **Validação:** `prisma validate` no CI; `prisma migrate deploy` em staging/prod

### 5.4 Políticas RLS (Resumo dos Caminhos + Hardening `f41–f43`)
| Caminho | Contexto | Tabelas | Política |
|---------|----------|---------|----------|
| **1. Tenant** | `current_organization_id` | Todas negócio | `organization_id = current_org` |
| **2. Carteira Gestor** | `current_actor_id` + `scope=GESTOR` | `Organization`, `User` (insert `INTEGRADOR`), `Session` (revoga `COORDENADOR`), `ConsumerAccount`, `ContractItem` (trigger coluna), `Charge`, `ClosingReport`, `Comodato*` (`manager_id` ao vivo), `Equipment*` (carteira) | `manager_id = current_actor_id` (hardening `f41` sem `FOR ALL` / `DELETE` e `list_gestor_charge_health` sem receita B2C) |
| **3. Carteira Integrador** | `current_actor_id` + `scope=INTEGRADOR` | `ConsumerAccount`, `ContractItem`, `Charge`, `EquipmentInventory`, `ComodatoChargeInventory` | `integrator_id = current_actor_id` |
| **4. Global SUPORTE & Estoquista** | `scope=SUPORTE` / `ESTOQUISTA` | Todas (`SUPORTE`) / estoque físico (`ESTOQUISTA`) | `true` (`SUPORTE`) ou escopo físico restrito (`ESTOQUISTA`) |
| **5. Catálogo SUPORTE** | `scope=SUPORTE` (escrita) / parceiros (leitura `config:read`) | `Product`, `ResponsibleCompany`, `ProductCompanyLink`, `LicensePrice`, `ProductParticipation`, `DelinquencyPolicy` | Escrita só SUPORTE; `Product` SELECT parceiros |
| **6. SYSTEM** | `scope=SYSTEM` (sem sessão) | `Charge`, `ChargeItem`, `ClosingReport`, `AsaasEvent`, `OperationalFeeEntry`, `AccessBlock`, `DelinquencyPolicy` (leitura) | `*_system_all` policies |
| **7. Extrato Gestor Distribuição** | `current_organization_id` | `DistributionLine`, `DistributionRun`, `DistributionInvoice` | `actor_org_id = current_org` |
| **8. Processador (XEQMATE)** | `scope=PROCESSADOR` | `list_processor_signal_accounts`, `list_processor_account_items_overview` | Escopo `PROCESSADOR`, sem PII/valores, `REVOKE ALL` de `anon`/`authenticated` |

> Verificação automatizada de isolamento por papel e hardening: `pnpm db:test:rls` (`scripts/test-rls-role-scopes.mjs`) e `scripts/test-rls-gestor-hardening.mjs`.

---

## 6. Onde Roda (Infraestrutura & Deploy)

### 6.1 Ambientes
| Ambiente | Finalidade | URL | Banco | Deploy |
|----------|------------|-----|-------|--------|
| **Development** | Desenvolvimento local | `http://localhost:3000` | PostgreSQL local (Docker) / Neon dev branch | `pnpm dev` |
| **Staging/Preview** | Validação PR, QA, UAT | `https://khroma-<pr>.vercel.app` | Neon branch / Supabase preview | Vercel Preview Deploy (auto PR) |
| **Production** | Produção | `https://khroma.app` (a definir) | Neon/Supabase/RDS Prod (managed) | Vercel Production + Backend Railway/Render/AWS |

### 6.2 Deploy Atual (Frontend)
| Componente | Provedor | Configuração |
|------------|----------|--------------|
| **Frontend (Next.js)** | Vercel | `vercel.json` com `buildCommand: "pnpm build"`, `outputDirectory: ".next"` |
| **Edge Middleware** | Vercel Edge | `src/middleware.ts` (auth, rate limit, CORS, security headers) |
| **Static Assets** | Vercel CDN | `/public`, `next/image` otimizado |
| **Environment Variables** | Vercel Project Settings | `DATABASE_URL`, `DIRECT_URL`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_SECRET`, `JWT_SECRET`, `ENCRYPTION_KEY`, `CORS_ALLOWED_ORIGINS`, `NEXT_PUBLIC_APP_URL` |

### 6.3 Deploy Backend (API Routes + Server Actions)
- **Mesmo deploy do Frontend** — Next.js App Router roda Server Actions e API Routes no mesmo processo
- **Serverless Functions** — Vercel Functions (max 60s, 1024MB); para jobs longos (fechamento, distribuição) → separar em worker dedicado (Railway/Render/AWS Lambda + SQS) na F5/F6

### 6.4 Banco de Dados Gerenciado
| Opção | Status | Detalhes |
|-------|--------|----------|
| **Neon** | ✅ Preferido | Branch por PR, autoscaling, point-in-time restore, pgvector pronto |
| **Supabase** | ✅ Alternativa | Auth nativo (não usado), Realtime, Edge Functions |
| **AWS RDS / Aurora** | ⏳ Futuro | Se necessário compliance específico ou custo volume |

### 6.5 Serviços Externos
| Serviço | Provedor | Status | Configuração |
|---------|----------|--------|--------------|
| **Gateway Pagamento** | Asaas | ✅ Homologação | `ASAAS_API_KEY`, `ASAAS_WEBHOOK_SECRET`, conta integrador/SUPORTE |
| **E-mail Transacional** | Resend / SendGrid / AWS SES | ⏳ Pendente (Q-16) | Necessário para notificações inadimplência (F6), MFA, convites |
| **Integrações Parceiros** | OMNI, MARTES, MKT, LUX | ⏳ Contratos (Q-09) | `OutboxEvent` → HMAC → retry exponencial → dead-letter → painel SUPORTE |
| **Observabilidade Erros** | Sentry | ⏳ A configurar | DSN no Vercel + `sentry.next.config.js` |
| **Analytics Produto** | PostHog | ⏳ A configurar | Eventos: `lead_ingested`, `charge_paid`, `access_granted`, `license_activated` |
| **Uptime** | UptimeRobot / Better Stack | ⏳ A configurar | `/api/health` endpoint |
| **Logs Estruturados** | Vercel Logs / Axiom / Datadog | ⏳ A configurar | JSON com `correlationId`, redação automática |

### 6.6 CI/CD Pipeline
```yaml
# .github/workflows/ci.yml (espelho do workflow ativo)
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    env:
      NODE_ENV: test
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm db:generate
      - run: pnpm deps:check
      - run: pnpm audit:security
      - run: bash scripts/verificar.sh --trilha sistema
```
- **Gate:** `bash scripts/verificar.sh --trilha sistema` **deve passar** em todo PR (`deadcode` roda como etapa interna com aviso)
- **Deploy Preview:** Automático no Vercel ao abrir PR
- **Deploy Production:** Manual (botão Vercel) após aprovação + UAT staging

### 6.7 Segredos & Configuração
| Segredo | Onde | Rotação |
|---------|------|---------|
| `DATABASE_URL` / `DIRECT_URL` | Vercel + Neon/Supabase | Rotação semestral |
| `ENCRYPTION_KEY` (AES-256-GCM) | Vercel + 1Password/Bitwarden | **Nunca rotacionar sem migração dados** (re-encrypt) |
| `JWT_SECRET` (session token) | Vercel | Rotação anual (invalida sessões) |
| `ASAAS_API_KEY` / `ASAAS_WEBHOOK_SECRET` | Vercel + Asaas Dashboard | Conforme política Asaas |
| `CORS_ALLOWED_ORIGINS` | Vercel | Lista explícita (produção + staging) |
| `NEXT_PUBLIC_APP_URL` | Vercel | `https://khroma.app` |

### 6.8 Backup & Disaster Recovery (F7)
| Item | Especificação |
|------|---------------|
| **Backup Automático** | Neon/Supabase: Point-in-time recovery (7 dias) + snapshot diário |
| **RPO** | < 24h (snapshot diário) |
| **RTO** | < 4h (restore testado em ensaio) |
| **Teste Restore** | Obrigatório antes do 1º deploy Prod (F7) |
| **Rollback App** | Imagem anterior Vercel mantida; swap < 5 min (R-26) |
| **Rollback DB** | `prisma migrate resolve --rolled-back` + restore snapshot |
| **Runbook ANPD** | Documentado em `docs/runbook-anpd.md` (F7) |

---

## 7. Observabilidade & Operação

### 7.1 Logs
- **Formato:** JSON estruturado (`src/lib/logger.ts`)
- **Campos:** `timestamp`, `level`, `message`, `correlationId`, `actorId`, `scope`, `action`, `entityType`, `entityId`, `durationMs`
- **Redação:** `maskDocument()`, `maskEmail()`, `maskCpf()` automáticos em `logger.ts`
- **Retenção:** 30 dias (Vercel) / 90 dias (Axiom/Datadog)

### 7.2 Métricas (Golden Signals)
| Métrica | Target | Alerta |
|---------|--------|--------|
| **Latência p95 (API)** | < 500ms | > 1s por 5min |
| **Taxa erro 5xx** | < 0.1% | > 1% por 5min |
| **Throughput (req/s)** | — | Queda > 50% baseline |
| **Saturação CPU/Mem** | < 70% | > 85% por 10min |
| **Queue Depth (Outbox)** | < 100 | > 500 por 15min |

### 7.3 Auditoria & Conformidade
- `AuditLog` queryável por SUPORTE em `/painel/auditoria` (paginado, filtros: ator, ação, entidade, período)
- Exportação CSV/XLSX com **prefixo `'`** em campos que parecem fórmulas (SB-12, F6)
- `ConsentRecord` por finalidade + versão documento
- `LegalDocumentVersion` status `VIGENTE` servido em `/termos`, `/privacidade`

---

## 8. Checklist de Prontidão por Fase

| Fase | Web | Backend | DB | Infra | Observabilidade |
|------|-----|---------|----|-------|-----------------|
| **F1 Fundação** | ✅ Scaffold, auth, layout, design system tokens | ✅ Auth, session, RBAC, RLS kernel, audit, rate limit, CORS | ✅ Schema base, migrações, RLS policies, seed | ✅ Vercel dev, Neon local, CI `verificar` | ✅ Logger, error envelope, correlationId |
| **F2 Hierarquia** | ✅ CRUD Gestor/Integrador/Funcionário (MFA UI em F7) | ✅ Services hierarquia, custódia, transferência, delegação | ✅ Tabelas hierarquia, índices, policies carteira | ✅ Vercel `gru1`, preview PRs | ✅ AuditLog antes/depois em cadastros |
| **F2b Leads** | ✅ Caixa entrada SUPORTE, triagem, atribuição | ✅ Ingestão API, DDD routing, duplicidade, conversão | ✅ `Lead`, `LeadEvent`, `DddRoute`, RLS | ✅ Rate limit PG + segredo | ✅ Log ingestão |
| **F3 Ativos** | ✅ Org consumidora, unidade, equipamento, rastreio por série | ✅ Assets, catálogo, F38, F40/F41, sinal operacional | ✅ Tabelas assets, equipamento, batch, request, PO | ✅ Índices compostos/parciais | ✅ Validação Zero Imagem signal |
| **F4 Licenciamento** | ✅ Contrato, item, habilitação, Direito de Uso, saldo | ✅ Licensing + Access (7 condições), concorrência | ✅ License, Scope, UserSeat, Contract, `KMC-0101`/`KMS-0101` | ✅ — | ✅ Auditoria de ativação |
| **F5 Comercial** | ✅ Cobrança, boleto, taxa, fechamento, Saúde Financeira | ✅ Asaas (plataforma + F39), webhook idempotente, fee ledger | ✅ Charge, FeeEntry, ClosingReport, AccessBlock | ✅ Sem cron (lazy eval) | ✅ Auditoria financeira |
| **F6 Operação** | ✅ Notificações in-app, reporte de erro, Visão Consolidada | ✅ Portfolio transfer, exportação CSV, reports | ✅ Notifications, `outbox_events`, DistributionRun/Line | ✅ Web Vitals `/api/vitals` | ✅ `ReportErrorButton` Zero Imagem |
| **F7 Entrega** | ⏳ Revisão jurídica (`docs/juridico/`) | ⏳ MFA admin (`SB-01`) | ⏳ Backup/restore testado (`SB-18`) | ⏳ WAF e runbooks ANPD/DDoS | ⏳ Alertas Sentry/PostHog/Uptime |

---

## 9. Decisões Técnicas Travadas (Não Reabrir)

| ID | Decisão | Referência |
|----|---------|------------|
| D1 | Identidade visual depois; tokens provisórios agora | `docs/archive/plano-desenvolvimento.md` D1 |
| D2 | Lead de landing page externa → ingestão autenticada por segredo | `ste-dev.md` D2 |
| D3 | Relações B2B apenas; B2C só Integrador → consumidor | `ste-dev.md` D3 |
| D4 | Onboarding Gestor/Integrador pelo SUPORTE | `ste-dev.md` D4 |
| D5 | Só SUPORTE cria Gestor; Integrador por SUPORTE ou Gestor | `ste-dev.md` D5 |
| D6 | Máquina inadimplência só SUPORTE configura | `ste-dev.md` D6 |
| D7 | Gestor `DEPARTED` → custódia SUPORTE sem recadastro | `ste-dev.md` D7 |
| D9 | Taxa R$ 2,00 fixa/boleto pago Asaas; zero canal Próprio/B2B | `ste-dev.md` D9 |
| D10 | Canal (`OWN`/`ASAAS`) fixo no cadastro do Integrador | `ste-dev.md` D10 |
| D11 | Reemissão gera nova taxa; cancelamento antes pagamento = estorno compensatório | `ste-dev.md` D11 |
| D12 | Sem split pagamento; distribuição por apuração posterior | `docs/archive/escopo-consolidado-khroma-crm.md` D-12 |
| D13 | Licenças pagas ao SUPORTE sempre via Asaas | `docs/archive/escopo-consolidado-khroma-crm.md` D-13 |
| D16 | Fechamento = retrato licenças ativas no momento | `docs/archive/escopo-consolidado-khroma-crm.md` D-16 |
| D25 | Só SUPORTE configura catálogo, participações, preços, DDD, políticas | `docs/archive/escopo-consolidado-khroma-crm.md` D-25 |
| D31 | Senha gerada pelo sistema, mostrada 1x, troca obrigatória 1º acesso | `docs/archive/escopo-consolidado-khroma-crm.md` D-31 |
| D33 | Cobrança inicial 3 ciclos: 1º integral, 2º pró-rata dias, 3º+ integral | `docs/archive/escopo-consolidado-khroma-crm.md` D-33 |

---

## 10. Dívidas Técnicas Conhecidas (`ste-dev.md` §3.5)

| ID | Dívida | Fase Quitação |
|----|--------|---------------|
| A1 | MFA SUPORTE não implementado (schema pronto) | F2 |
| A2 | Sanitização exportação CSV/XLSX (fórmulas) | F6 |
| A3 | Identidade visual provisória | Quando marca entregue |
| A4 | Seed não roda em pipeline automatizado | F7 |
| A5 | Textos legais são rascunho | Revisão jurídica pré-Prod |
| A6 | Rate limiter PostgreSQL compartilhado; memória local apenas para testes | ✅ Evoluído em 2026-12-25 e endurecido para fail-closed em 2026-12-30 |

---

**Fim do TRD v1.3**  
**Próxima revisão:** Ao concluir F7 (Go-live / Produção) — validar checklist de produção e hardening final.