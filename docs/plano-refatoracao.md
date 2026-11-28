# KHROMA CRM — Plano Detalhado de Refatoração (STE-DEV Fluxo B)

**Versão:** 1.0
**Data:** 2026-11-28
**Trilha:** Sistema (S) — multiusuário, multitenant, com financeiro
**Base:** `docs/ste-dev.md` (v1.0), auditoria de arquivos, regras R-01 a R-51

---

## 1. Premissas do Fluxo B (Legado/Refatoração)

- **R-15:** Baseline 100% verde antes da primeira alteração (suíte de caracterização: 351 testes)
- **R-27:** Review Gate do Dev Solo — cada fatia: diff + testes + `verificar` verde
- **R-48:** Zero código morto (`knip`/`ts-prune`) — expurgar testes zumbis (`test.skip`)
- **R-03:** Um arquivo = um papel; services ≤ 410 linhas, components/hooks ≤ 100 linhas
- **R-02:** Sem termos vagos (`handle*`, `process*`, `manage*`, `helper`, `utils`)
- **Migração sem fachada:** consumidor migra na mesma fatia que move a função (Decisão Dev Solo 2026-11-22)

---

## 2. Matriz de Prioridade (Precedência STE-DEV)

| Prioridade | Critério | Ação |
|------------|----------|------|
| **P0** | Segurança / Bloqueio Prod | Rate limiter Redis (A6), MFA SUPORTE (A1) |
| **P1** | Correção Funcional / MUST | Split `contracts-service.ts` (925 linhas), `product-full-service.ts` (430) |
| **P2** | Regras SHOULD / Qualidade | R-02 renomear `process*` → verbos canônicos, componentes > 100 linhas |
| **P3** | Dívida conhecida | Export sanitization (A2), seed automatizado (A4), textos legais (A5) |

---

## 3. Fatias de Refatoração (Vertical, uma por vez)

### Fatia 1 — Rate Limiter Distribuído (P0, A6)
**Objetivo:** Substituir `Map` em memória por Redis/Upstash KV antes de tráfego multi-instância
**Arquivos:**
- `src/server/rate-limit.ts` — novo store Redis
- `docs/ste-dev.md` — registrar provisionamento Upstash
**Validação:** `pnpm test`, `pnpm verificar --trilha sistema`

### Fatia 2 — MFA SUPORTE (P0, A1)
**Objetivo:** Implementar enrollment e verificação TOTP (schema já existe: `mfaSecretEncrypted`, `mfaEnabled`)
**Arquivos:**
- `src/modules/auth/server/mfa-enrollment.ts` (novo)
- `src/modules/auth/server/mfa-verification.ts` (novo)
- `src/app/painel/configuracoes/components/mfa-setup.tsx` (novo)
**Validação:** testes de caracterização + `verificar`

### Fatia 3 — Split `contracts-service.ts` (P1, R-03)
**Objetivo:** Decompor 925 linhas em sub-domínios funcionais (sem fachada, migração mesma fatia)
**Sub-domínios identificados:**
| Novo Arquivo | Responsabilidade | Linhas Estimadas |
|--------------|------------------|------------------|
| `consumer-account-service.ts` | CRUD conta consumidor, dueDay, lead conversion | ~180 |
| `contract-asset-service.ts` | CRUD ativos (ContractItem), liga/desliga, S/N, serviços filhos | ~280 |
| `non-khroma-equipment-service.ts` | Submissão equipamento terceiros para homologação | ~120 |
| `contract-reconciliation-service.ts` | `reconcileConsumerAccountCrmService` (já existe) | ~80 |
**Migração:** Atualizar imports em `src/app/painel/consumidores/...`, `src/app/painel/configuracoes/actions/`
**Validação:** Suíte 100% verde antes e depois, `tsc --noEmit`, `eslint`, `next build`

### Fatia 4 — Split `product-full-service.ts` (P1, R-03)
**Objetivo:** Extrair helpers de sincronização (price, link, participation, hardware services)
**Novos arquivos (domain puro, sem framework):**
| Arquivo | Função |
|---------|--------|
| `src/modules/catalog/domain/price-sync.ts` | `syncFullProductPrice`, `attachInitialPrice` |
| `src/modules/catalog/domain/link-sync.ts` | `syncFullProductCompanyLink`, `attachInitialLink` |
| `src/modules/catalog/domain/participation-sync.ts` | `syncFullProductActorParticipation`, `attachActorParticipations`, `attachInitialParticipation` |
| `src/modules/catalog/domain/hardware-service-sync.ts` | `syncProductHardwareServices` |
**`product-full-service.ts`** fica com orquestração (`createFullProduct`, `updateFullProduct`) ≤ 200 linhas
**Validação:** Mesma suíte de caracterização verde

### Fatia 5 — R-02: Renomear `process*` → Verbos Canônicos (P2)
| Atual | Novo | Arquivo |
|-------|------|---------|
| `processAsaasEvent` | `applyAsaasEvent` | `src/modules/billing/server/asaas-webhook-service.ts` |
| `processRmaReplacement` | `executeRmaReplacement` | `src/modules/equipment/server/equipment-service.ts` |
| `processLoginAttempt` | `authenticateUser` | `src/modules/auth/server/login-action.ts` |
**Regra:** Verbo exato da ação (R-02, R-23). Atualizar imports e testes na mesma fatia.

### Fatia 6 — Componentes UI > 100 linhas (P2, R-03)
**Estratégia:** Extrair sub-componentes puros (declarativos, zero I/O, R-04) para `components/ui/` ou colocalizados
**Prioridade alta (maiores):**
1. `CatalogAssetForm.tsx` (398) → `AssetFormFields`, `AssetServiceSelector`, `AssetSerialInput`
2. `Sidebar.tsx` (236) → `NavSection`, `NavItem`, `UserMenu`
3. `ToggleAssetButton.tsx` (177) → `AssetStatusBadge`, `AssetToggleAction`
4. `Modal.tsx` (177) → `ModalHeader`, `ModalDismissConfirm`, `ModalBody` (já parcialmente)
5. `Faturamento/sections.tsx` (189) → `PeriodSelector`, `ChargeSummaryTable`, `DistributionActions`
6. `Financeiro/report-section.tsx` (180) → `ReportFilters`, `ReportTable`, `ReportActions`
**Padrão:** Cada sub-componente ≤ 100 linhas, tipado, testado com `vitest` + `@testing-library/react`

### Fatia 7 — Sanitização de Exportação (P3, A2)
**Objetivo:** Implementar prefixo `'` em fórmulas CSV/XLSX (anti-injection)
**Arquivos:** Novo `src/lib/export-sanitize.ts`, integração em relatórios (F6)

### Fatia 8 — Seed Automatizado (P3, A4)
**Objetivo:** `prisma/seed.ts` em pipeline de provisionamento (F7)
**Arquivos:** `scripts/seed-catalog.ts`, `scripts/seed-companies.ts` → consolidar em `prisma/seed.ts`

### Fatia 9 — Textos Legais (P3, A5)
**Objetivo:** Revisão jurídica de `/privacidade`, `/termos`, rodapé (CF-08)
**Arquivos:** `src/app/privacidade/page.tsx`, `src/app/termos/page.tsx`, `src/design-system/legal-draft-notice.tsx`

---

## 4. Checklist por Fatia (Definition of Done Comum)

- [ ] Incertezas alinhadas com Dev Solo antes do código (R-25)
- [ ] `scripts/verificar.sh --trilha sistema` executado e verde (lint, typecheck, testes, build)
- [ ] Diff conciso por camada entregue ao Dev Solo (R-27)
- [ ] Decisões em `docs/ste-dev.md`, termos em `docs/glossario.md`
- [ ] Exceções com `// ste-exception R-XX: motivo` no código
- [ ] Zero segredo em bundle (R-31) e zero literal no repo (R-43)
- [ ] Checklist segurança `seguranca-app.md` marcada ou N/A justificado
- [ ] Checklist conformidade `conformidade-lgpd.md` marcada ou N/A justificado
- [ ] Componentes declarativos < 100 linhas, tokens, A11y, `AlertDialog` (R-12, R-13, R-29)
- [ ] `knip` sem exports órfãos; testes zumbis expurgados (R-48)
- [ ] Checklist performance `references/performance.md` §7 marcada (R-49 a R-51)
- [ ] Testes lineares (ciclomática ≤ 5), AAA, Data Builders (R-03, R-15)
- [ ] Teste de regressão para bug corrigido
- [ ] Rollback < 5 min descrito em `docs/ste-dev.md`

---

## 5. Comandos de Verificação Contínua

```bash
# Qualidade (portão)
pnpm verificar --trilha sistema

# Isolados
pnpm lint
pnpm typecheck
pnpm test
pnpm deadcode          # knip - R-48
pnpm deps:check        # dependency-cruiser - arquitetura
pnpm audit:security    # SCA - SB-24
pnpm build             # next build
```

---

## 6. Estimativa de Esforço (Fatias Sequenciais)

| Fatia | Arquivos Alterados | Testes Afetados | Risco | Estimativa |
|-------|-------------------|-----------------|-------|------------|
| 1. Rate Limiter Redis | 2-3 | ~15 | Baixo | 1 sessão |
| 2. MFA SUPORTE | 4-5 | ~20 | Médio | 2 sessões |
| 3. Split contracts-service | 8-10 | ~80 | Alto | 3 sessões |
| 4. Split product-full-service | 5-6 | ~30 | Médio | 2 sessões |
| 5. Renomear process* | 3 | ~10 | Baixo | 0.5 sessão |
| 6. Componentes UI > 100 | 25+ | ~50 | Médio | 4 sessões |
| 7. Export sanitization | 2-3 | ~10 | Baixo | 1 sessão |
| 8. Seed automatizado | 2-3 | ~5 | Baixo | 0.5 sessão |
| 9. Textos legais | 3 | 0 | Baixo | 1 sessão (jurídico) |

**Total estimado:** ~15 sessões de trabalho focado (uma fatia por vez, baseline verde entre cada)

---

## 7. Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Quebra de RLS ao mover queries | Média | Alto | Testes de caracterização por serviço + matriz anti-IDOR |
| Import cycle ao extrair domain | Baixa | Médio | `dependency-cruiser` roda no `verificar` |
| Perda de contexto de auditoria | Baixa | Alto | `recordAudit` mantido em cada serviço; before/after idênticos |
| Dev Solo não aprova diff | Baixa | Bloqueio | Diffs pequenos, uma fatia por vez, R-27 explícito |

---

## 8. Próximos Passos Imediatos

1. **Dev Solo aprova este plano** (R-27)
2. **Inicializar Git** (item 10 pendências pré-produção) — commit atômico por fatia
3. **Executar baseline:** `pnpm verificar --trilha sistema` — confirmar 351 testes verdes
4. **Iniciar Fatia 1** (Rate Limiter Redis) — menor risco, desbloqueia Prod serverless

---

**Última atualização:** 2026-11-28
**Próxima revisão:** ao concluir Fatia 1