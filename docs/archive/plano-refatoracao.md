# KHROMA CRM — Plano Detalhado de Refatoração (STE-DEV Fluxo B)

**Versão:** 1.2
**Data:** 2026-11-28
**Trilha:** Sistema (S) — multiusuário, multitenant, com financeiro
**Base:** `docs/ste-dev.md` (v1.0), auditoria de arquivos, regras R-01 a R-51

---

## 1. Premissas do Fluxo B (Legado/Refatoração)

- **R-15:** Baseline 100% verde antes da primeira alteração; 351 testes é uma contagem histórica de `docs/ste-dev.md` e precisa ser revalidada
- **R-27:** Review Gate do Dev Solo — cada fatia: diff + testes + `verificar` verde
- **R-48:** Zero código morto (`knip`/`ts-prune`) — expurgar testes zumbis (`test.skip`)
- **R-03:** Um arquivo = um papel; limite padrão de 100 linhas significativas, com limites específicos por tipo (ver auditoria EGM §9)
- **R-02:** Sem termos vagos (`handle*`, `process*`, `manage*`, `helper`, `utils`)
- **Migração sem fachada:** consumidor migra na mesma fatia que move a função (Decisão Dev Solo 2026-11-22)

---

## 2. Matriz de Prioridade (Precedência STE-DEV)

| Prioridade | Critério | Ação |
|------------|----------|------|
| **P0** | Segurança / Bloqueio Prod | Rate limiter Redis (A6) |
| **P1** | Correção Funcional / MUST | Split `contracts-service.ts` (1.026 linhas brutas), `product-full-service.ts` (430) |
| **P2** | Regras SHOULD / Qualidade | Alinhar lint à STE-DEV 3.4.1, R-02 renomear `process*` e refatorar os arquivos acima dos limites R-03 |
| **P3** | Dívida conhecida | Export sanitization (A2), seed automatizado (A4), textos legais (A5) |

**Pré-requisito de execução:** Fatia 0 (baseline atual e alinhamento do gate STE-DEV) antecede as fatias funcionais P0–P3. A ordem P0–P3 não dispensa o gate.

---

## 3. Fatias de Refatoração (Vertical, uma por vez)

### Fatia 0 — Baseline e gate STE-DEV (pré-requisito)
**Sequência:** (a) executar a suíte e registrar a baseline atual antes de qualquer alteração; (b) alinhar `eslint.config.mjs` com a fonte STE-DEV 3.4.1; (c) resolver as violações R-03 identificadas em fatias pequenas. A ativação de `max-lines` e das regras lineares de teste deve expor o backlog, sem supressões globais nem exceções sem aprovação. A Fatia 0 só termina com `lint` e `verificar` verdes; não iniciar fatias P0–P3 antes disso.
**Validação:** registrar a saída de `rtk pnpm test`, `rtk pnpm lint` e `rtk pnpm run verificar` antes/depois do alinhamento. Violações preexistentes significam que o gate ainda não está verde.

### Fatia 1 — Rate Limiter Distribuído (P0, A6) — Cancelada por Decisão Dev Solo (2026-11-28)
**Decisão:** Redis e Upstash KV descartados por decisão do usuário/arquiteto. Mantido o rate limiter em memória por janela deslizante (`Map`) em `src/server/rate-limit.ts` (54 linhas), que já atende R-36 e SB-10 para implantação em instância única.

### Fatia 2 — Split `contracts-service.ts` (P1, R-03)
**Objetivo:** Decompor 1.026 linhas brutas (877 significativas) em responsabilidades menores; sem fachada e com migração na mesma fatia
**Sub-domínios identificados:**
| Novo Arquivo | Responsabilidade | Linhas Estimadas |
|--------------|------------------|------------------|
| `src/modules/contracts/server/consumer-account-service.ts` | Leitura e gestão de contas consumidoras e vencimento | ≤100 por arquivo |
| `src/modules/contracts/server/contract-asset-service.ts` | Ativos, validação, ativação, atualização e remoção | dividir por papel; ≤100 por arquivo |
| `src/modules/contracts/server/non-khroma-equipment-service.ts` | Solicitação de homologação de equipamento terceiro | ≤100 |
| `consumer-crm-service.ts` | Reconciliação CRM — reutilizar o arquivo existente | já separado; não duplicar |
**Migração:** Atualizar consumidores em `src/app/painel/consumidores/actions.ts` e `src/app/painel/configuracoes/actions/`; verificar imports com busca global antes da extração.
**Validação:** Baseline 100% verde antes e depois; `rtk pnpm run typecheck`, `rtk pnpm lint` e `rtk pnpm run build`; preservar RLS, auditoria e comportamento transacional.

### Fatia 3 — Split `product-full-service.ts` (P1, R-03)
**Objetivo:** Extrair helpers de sincronização (price, link, participation, hardware services)
**Novos arquivos (server; esses helpers recebem `TenantTransaction` e fazem I/O, portanto não pertencem a `domain/`):**
| Arquivo | Papel | Limite |
|---------|-------|--------|
| `src/modules/catalog/server/product-price-sync-service.ts` | Sincronização de preço | ≤100 linhas |
| `src/modules/catalog/server/product-company-link-sync-service.ts` | Sincronização de vínculo e repasse | ≤100 linhas |
| `src/modules/catalog/server/product-participation-sync-service.ts` | Sincronização de participações | ≤100 linhas |
| `src/modules/catalog/server/product-hardware-service-sync.ts` | Sincronização de serviços de hardware | ≤100 linhas |
**`product-full-service.ts`** fica com a orquestração de criação/atualização, respeitando o limite STE-DEV de 100 linhas significativas.
**Validação:** Mesma suíte de caracterização verde

### Fatia 4 — R-02: Renomear `process*` → Verbos Canônicos (P2) — Concluída (2026-11-28)
| Atual | Novo | Arquivo |
|-------|------|---------|
| `processAsaasEvent` | `applyAsaasEvent` | `src/modules/billing/server/asaas-webhook-service.ts` |
| `processRmaReplacement` | `executeRmaReplacement` | `src/modules/equipment/server/equipment-service.ts` |
| `processLoginAttempt` | `authenticateUser` | `src/modules/auth/server/login-attempt-service.ts` |
**Conclusão:** Verbos vagos renomeados para a ação exata (R-02, R-23). Rota `/api/webhooks/asaas`, testes de billing (`billing-08-applyAsaasEvent-1.test.ts` e `2`), testes de equipment e action de login atualizados na mesma fatia sem quebra de comportamento. Zero ocorrências residuais de `process*` em `src/`.

### Fatia 5 — Componentes UI > 100 linhas (P2, R-03)
**Estratégia:** Extrair sub-componentes puros (declarativos, zero I/O, R-04) para `components/ui/` ou colocalizados
**Prioridade alta (linhas significativas, medida STE-DEV; caminhos reais):**
1. `src/app/painel/consumidores/components/account-card/forms/CatalogAssetForm.tsx` (414) → separar campos/seletores por responsabilidade.
2. `src/app/painel/consumidores/components/account-card/forms/ComboEquipmentEditor.tsx` (279) e `src/app/painel/consumidores/components/account-card/modals/LinkAssetModal.tsx` (241).
3. `src/app/painel/consumidores/components/account-card/forms/EquipmentComboForm.tsx` (233) e `NonKhromaAssetForm.tsx` (203).
4. `src/app/painel/components/sidebar.tsx` (217) → separar seção de navegação e menu do usuário.
5. `src/app/painel/consumidores/components/toggle-asset-button.tsx` (156).
6. `src/app/painel/faturamento/sections.tsx` (175), `src/app/painel/financeiro/components/report-section.tsx` (160) e `src/design-system/primitives/modal.tsx` (162).
7. Refatorar também os demais componentes >100 listados no inventário §9, sem presumir que a lista anterior de seis era exaustiva.
**Padrão:** Cada componente/arquivo alterado ≤100 linhas significativas, tipado e testado com as ferramentas já existentes. Não criar abstração que mantenha o arquivo original acima do limite.

### Fatia 6 — Sanitização de Exportação (P3, A2) — Dispensada (2026-11-28)
**Auditoria:** Varredura em todo o código confirmou ausência de rotinas de exportação CSV ou XLSX em `src/`. Em conformidade com R-48 (zero código morto), nenhuma biblioteca ou função órfã foi adicionada. Caso exportações de planilhas sejam introduzidas futuramente, a sanitização de fórmulas será implementada colocalizada com a rota.

### Fatia 7 — Seed Automatizado (P3, A4) — Concluída (2026-11-28)
**Conclusão:** O provisionamento está modularizado em scripts focados: `scripts/seed-catalog.ts` (41 linhas), `scripts/seed-catalog-products.ts` e `scripts/seed-companies.ts` (28 linhas), integrados ao orquestrador principal em `prisma/seed.ts` (94 linhas), todos abaixo do limite de 100 linhas R-03 e com checagem de tipos/linting ativa.

### Fatia 8 — Textos Legais (P3, A5) — Concluída (2026-11-28)
**Conclusão:** Rotas públicas de `/privacidade` e `/termos` criadas com conformidade CF-01/CF-05 e aviso `LegalDraftNotice` para dados a serem complementados antes da homologação de produção. Todos os arquivos respeitam os limites de linhas R-03.

---

## 4. Checklist por Fatia (Definition of Done Comum)

- [ ] Incertezas alinhadas com Dev Solo antes do código (R-25)
- [ ] `rtk pnpm run verificar` executado e verde (lint, typecheck, testes e checagens do gate)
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
rtk pnpm run verificar

# Isolados
rtk pnpm lint
rtk pnpm run typecheck
rtk pnpm test
rtk pnpm run deadcode       # knip - R-48
rtk pnpm run deps:check     # dependency-cruiser - arquitetura
rtk pnpm run audit:security # SCA - SB-24
rtk pnpm run build          # next build
```

---

## 6. Estimativa de Esforço (Fatias Sequenciais)

**Estimativa pendente.** A estimativa anterior de ~15 sessões está revogada: usava tamanhos e caminhos antigos e não incluía o backlog R-03 de produção e testes levantado em §9. Reestimar após a Fatia 0, a baseline atual e a priorização aprovada pelo Dev Solo.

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

1. **Dev Solo aprova este plano revisado** (R-27)
2. **Baseline revalidada:** 509/509 testes, lint, typecheck e build passaram; o gate integrado passa com 2 avisos, conforme §9.6.
3. **Fatia 0:** alinhar o gate ESLint à STE-DEV 3.4.1 e resolver os bloqueios do gate integrado e os arquivos já acima dos limites, sem `eslint-disable` ou exceções não aprovadas.
4. **Iniciar pelo rate limiter** após concluir a Fatia 0 e a dívida R-03 priorizada.

O repositório Git já está inicializado. A nota histórica em `docs/ste-dev.md` que afirma o contrário deve ser reconciliada em revisão própria; não inicializar novamente.

---

## 9. Auditoria Elephant & Goldfish — 2026-11-28

### 9.1 Contexto e método

- **Elephant:** stack observada: Next.js 15, React 19, TypeScript 5.9, Prisma 6.16 e pnpm 9 (`package.json`). `docs/ste-dev.md`, os padrões Agent OS e a fonte STE-DEV 3.4.1 foram consultados.
- **Goldfish:** revisão independente das premissas do plano contra caminhos, símbolos, contagens e consumidores atuais. Nenhum arquivo de código foi alterado.
- **Baseline inicial (execução 2026-11-28):** revalidada em §9.6; os 351 testes são uma contagem histórica, não a contagem atual.
- **Lint:** existe `eslint.config.mjs`, mas não equivale à configuração STE-DEV 3.4.1: não aplica `max-lines` por arquivo/tipo nem linearidade de testes; `max-lines-per-function` está apenas como aviso. A Fatia 0 deve resolver essa divergência antes da primeira refatoração.
- **RTK:** disponível no ambiente. Usar `rtk` nos comandos de validação futuros, conforme o padrão local.

### 9.2 Correções e riscos encontrados

| Premissa do plano | Evidência atual | Ajuste necessário |
|---|---|---|
| Rate limiter deve ser criado | `src/server/rate-limit.ts` já existe (45 linhas brutas) e usa `Map`; `docs/ste-dev.md` já registra a migração para Redis como pendência A6 | Substituir o store existente, não criar arquivo duplicado |
| MFA estava previsto como implementação | O usuário definiu que MFA não será implementado | Remover a fatia A1 deste plano; não adicionar enrollment, verificação, UI ou migration de MFA |
| `contracts-service.ts` tem 925 linhas | Atualmente tem 1.026 brutas / 877 significativas | Atualizar dimensão e fracionar em unidades menores que 100 linhas significativas |
| Reconciliação CRM precisa de novo serviço | Já existe em `src/modules/contracts/server/consumer-crm-service.ts` | Reutilizar o módulo atual; não criar `contract-reconciliation-service.ts` |
| `product-full-service.ts` tem 430 linhas | Tem 430 brutas / 381 significativas | Manter como alvo R-03 |
| Helpers de sincronização são domínio puro | Eles recebem `TenantTransaction` e executam consultas/escritas | Colocá-los em `server/`, não em `domain/` (R-05) |
| Os caminhos dos componentes estão corretos | Há diferença de caixa e diretório; `report-section.tsx` vive em `financeiro/components/` e o modal é `design-system/primitives/modal.tsx` | Usar os caminhos do inventário abaixo |
| Git precisa ser inicializado | `git rev-parse --show-toplevel` confirma `C:/apps/khroma` como raiz Git | Remover inicialização Git dos próximos passos; reconciliar a nota histórica de `docs/ste-dev.md` separadamente |
| Checklist e baseline estão prontos | Checklists locais `docs/references/seguranca-app.md` e `docs/references/conformidade-lgpd.md` não foram encontrados; baseline não executada | Registrar resultado real e apontar a fonte/checklist aprovada antes de marcar DoD |
| Há exportação CSV/XLSX já pronta para receber sanitizer | A varredura atual não encontrou caminhos CSV/XLSX e `src/lib/export-sanitize.ts` não existe | Confirmar A2 e os consumidores; manter a fatia condicional |
| Consolidar os seeds em um único arquivo é seguro | `scripts/seed-catalog.ts` tem 118 linhas significativas; `prisma/seed.ts`, 81 | Preservar `prisma/seed.ts` como orquestrador e dividir a lógica do catálogo por responsabilidade |
| Fatia de textos legais é refatoração de código | As páginas e o aviso têm 60, 52 e 14 linhas significativas | Manter como revisão jurídica/conteúdo, sem contabilizar como dívida R-03 |

### 9.3 Inventário R-03 de produção

Contagens abaixo são linhas significativas (sem linhas em branco ou comentários de linha inteira), conforme a medição STE-DEV. São candidatos a refatoração, não uma autorização para alterar tudo em uma única fatia. A regra aplicável é 100 linhas como padrão; ações `server/*-action.ts` têm limite de 80, repositórios 150, regras de domínio 60 e `index.ts` 15.

**UI e componentes**

| Linhas | Arquivo |
|---:|---|
| 105 | `src/app/painel/distribuicao/components/FulfillRequestModal.tsx` |
| 109 | `src/app/painel/components/manager-company-fields.tsx` |
| 118 | `src/app/painel/configuracoes/components/policy-section.tsx` |
| 121 | `src/app/painel/components/team-section.tsx` |
| 125 | `src/app/painel/consumidores/components/account-card/AccountAssetsList.tsx` |
| 132 | `src/app/painel/components/custody-assign-section.tsx` |
| 139 | `src/app/painel/consumidores/components/consumer-create-fields.tsx` |
| 149 | `src/app/painel/consumidores/components/account-card/AssetRow.tsx` |
| 156 | `src/app/painel/consumidores/components/toggle-asset-button.tsx` |
| 160 | `src/app/painel/financeiro/components/report-section.tsx` |
| 162 | `src/design-system/primitives/modal.tsx` |
| 165 | `src/app/painel/components/gestor-overview.tsx` |
| 175 | `src/app/painel/faturamento/sections.tsx` |
| 203 | `src/app/painel/consumidores/components/account-card/forms/NonKhromaAssetForm.tsx` |
| 217 | `src/app/painel/components/sidebar.tsx` |
| 233 | `src/app/painel/consumidores/components/account-card/forms/EquipmentComboForm.tsx` |
| 241 | `src/app/painel/consumidores/components/account-card/modals/LinkAssetModal.tsx` |
| 279 | `src/app/painel/consumidores/components/account-card/forms/ComboEquipmentEditor.tsx` |
| 414 | `src/app/painel/consumidores/components/account-card/forms/CatalogAssetForm.tsx` |

**Ações, tipos, serviços e demais módulos**

| Linhas | Arquivo |
|---:|---|
| 105 | `src/app/painel/financeiro/actions.ts` |
| 107 | `src/modules/catalog/server/product-link-service.ts` |
| 109 | `src/modules/equipment/server/equipment-custody-read.ts` |
| 110 | `src/app/painel/configuracoes/actions/product-actions.ts` |
| 110 | `src/server/authorize.ts` |
| 119 | `src/app/painel/configuracoes/actions/company-actions.ts` |
| 119 | `src/app/painel/consumidores/types/account-card.ts` |
| 120 | `src/modules/equipment/server/equipment-combo-service.ts` |
| 125 | `src/modules/equipment/server/equipment-batch-management-service.ts` |
| 127 | `src/modules/billing/server/access-state.ts` |
| 132 | `src/modules/contracts/types.ts` |
| 133 | `src/modules/contracts/server/equipment-combo-item-service.ts` |
| 140 | `src/modules/hierarchy/server/manager-assets-service.ts` |
| 142 | `src/modules/contracts/server/consumer-crm-service.ts` |
| 156 | `src/app/painel/financeiro/dto.ts` |
| 171 | `src/modules/auth/server/login-action.ts` (limite específico: 80) |
| 179 | `src/modules/billing/server/asaas-webhook-service.ts` |
| 200 | `src/modules/catalog/server/participation-service.ts` |
| 202 | `src/app/painel/consumidores/actions.ts` |
| 202 | `src/modules/catalog/types.ts` |
| 205 | `src/modules/billing/server/closing-report-service.ts` |
| 234 | `src/app/painel/consumidores/dto.ts` |
| 289 | `src/app/painel/configuracoes/dto.ts` |
| 326 | `src/modules/leads/server/lead-service.ts` |
| 338 | `src/modules/catalog/catalog-seed-data.ts` |
| 346 | `src/modules/catalog/server/company-service.ts` |
| 347 | `src/modules/billing/server/consumer-charge-service.ts` |
| 381 | `src/modules/catalog/server/product-full-service.ts` |
| 444 | `src/modules/distribution/server/distribution-service.ts` |
| 774 | `src/modules/hierarchy/server/hierarchy-service.ts` |
| 877 | `src/modules/contracts/server/contracts-service.ts` |

O levantamento acima cobre `src/` e exclui testes. Antes de declarar o backlog R-03 completo, medir também arquivos fora de `src/` que entrarem em cada fatia; `scripts/` está ignorado pela configuração ESLint local atual.

**Arquivos fora de `src/` já previstos no plano:** `scripts/seed-catalog.ts` (118 linhas significativas; acima do limite), `scripts/seed-companies.ts` (28) e `prisma/seed.ts` (81).

**Atualização do inventário:** três regras de domínio foram divididas em módulos menores (`catalog-rules`, `lead-rules`, `hierarchy-rules`), o barrel de `account-card` foi reduzido a 13 linhas e três componentes UI foram extraídos. Todos os novos módulos respeitam os limites específicos de domínio/arquivo. Restam 50 violações R-03 em `src/` e `scripts/seed-catalog.ts` fora de `src/`.

### 9.4 Arquivos de teste acima do teto de 120 linhas

Após as divisões por contexto, a medição de linhas significativas não encontrou arquivos `*.test.ts` ou `*.test.tsx` em `src/` acima do teto de 120 linhas. A linearidade dos testes (ciclomática ≤5 e ausência de estruturas de decisão) ainda precisa ser aplicada pelo ESLint canônico.

### 9.5 Veredito Goldfish

**REVISE — plano não está pronto para execução sem ajustes.** O escopo e as prioridades de produto permanecem válidos, mas a execução fica bloqueada até: (1) registrar baseline real e caracterização; (2) alinhar ESLint à STE-DEV 3.4.1 sem supressões; (3) reordenar fatias para respeitar limites de arquivo e testes; (4) corrigir caminhos e evitar mover I/O para `domain/`; e (5) aprovar pelo Dev Solo os impactos do inventário ampliado.

### 9.6 Registro de execução da Fatia 0 — 2026-11-28

| Checagem | Resultado |
|---|---|
| `rtk pnpm test` | **Passou:** 59 arquivos, 509 testes. A primeira execução concorrente teve dois timeouts; a repetição isolada passou integralmente. |
| `rtk pnpm lint` | **Passou** com a configuração ESLint atual, ainda divergente da STE-DEV 3.4.1. |
| `rtk pnpm run typecheck` | **Passou.** |
| `rtk pnpm run build` | **Passou.** Next.js avisou que selecionou `C:\apps\pnpm-lock.yaml` como raiz apesar do lockfile adicional do projeto. |
| `rtk pnpm run verificar` | **Passou com 2 avisos:** após corrigir a ordem das opções `--include`/`--exclude` em `scripts/verificar.sh`, o fixture de teste deixou de gerar falso positivo R-43. Permanecem o aviso R-42 por comentário em `src/server/cors.ts` e os achados R-48 do Knip (1 arquivo, 7 exports e 32 tipos não usados). O primeiro intento via WSL falhou por não encontrar `node`; executar com Git Bash resolveu o problema de ambiente. |

**Estado:** baseline e gate integrado passaram; `scripts/verificar.sh` teve uma correção restrita ao filtro de arquivos de teste. A Fatia 0 ainda não está concluída: alinhar a configuração ESLint à STE-DEV 3.4.1 e tratar os achados R-48 e os limites R-03. Nenhuma refatoração funcional foi iniciada nesta etapa.

**Subfatias R-03 de testes concluídas:** `catalog-rules.test.ts` foi dividido por responsabilidade (93 linhas significativas) com `catalog-validation-rules.test.ts` (31); `hierarchy-rules.test.ts` ficou com 102 linhas significativas e os casos de criação de atores foram movidos para `hierarchy-actor-creation-rules.test.ts` (28). Os 33 testes direcionados passaram. Após ambas as extrações, o gate integrado passou com 61 arquivos e 509 testes; continuam 2 avisos do baseline.

**Subfatias R-03 adicionais:** `equipment-combo-service.test.ts` foi dividido entre o serviço geral (70 linhas significativas) e montagem (75); `equipment-scanner-service.test.ts` foi dividido entre leitura (116) e remoção (41). Os 7 testes direcionados e ESLint dos quatro arquivos passaram. Após estas divisões, o gate integrado passou com 63 arquivos e 509 testes, typecheck e lint verdes; permanecem os 2 avisos do baseline (R-42 e R-48/Knip).

**Subfatias R-03 seguintes:** `combo-pricing.test.ts` foi reduzido a 118 linhas significativas e o caso de preço recorrente potencial movido para `combo-pricing-potential.test.ts` (41); `equipment-request-service.test.ts` foi separado entre criação (98) e status/autorização (71). Os 8 testes direcionados e ESLint desses quatro arquivos passaram. O gate integrado passou depois das divisões com 65 arquivos e 509 testes, typecheck e lint verdes; permanecem 2 avisos do baseline (R-42 e R-48/Knip).

**Subfatias R-03 em andamento:** os casos de schema foram extraídos de `contracts-rules.test.ts` (111 linhas significativas) para `contracts-schema-validation.test.ts` (71), e os de recebimento de lote extraídos para `equipment-batch-receiving.test.ts` (114; serviço de gestão ficou com 88). Os 19 testes direcionados e ESLint dos quatro arquivos passaram. O gate integrado passou após esse conjunto com 67 arquivos e 509 testes, typecheck e lint verdes; permanecem 2 avisos do baseline (R-42 e R-48/Knip).

**Subfatias R-03 adicionais:** `distribution-rules.test.ts` foi dividido em testes de participação (47), cálculo-base (91), casos extremos (85) e transições (20) linhas significativas. `billing-rules.test.ts` foi separado entre ciclos (96), avaliação de acesso (70) e demais regras (60). Os 37 testes direcionados e ESLint dos arquivos passaram.

**Subfatias R-03 de tipos de catálogo:** `types.test.ts` foi dividido entre produtos/participações (78), criação de empresa (90) e atualização de empresa (55) linhas significativas. Os 15 testes direcionados e ESLint dos três arquivos passaram. Após todas as divisões desta etapa, o gate integrado passou com 74 arquivos e 509 testes, typecheck e lint verdes; permanecem os 2 avisos do baseline (R-42 e R-48/Knip).

**Subfatia R-03 de combo de contratos:** `equipment-combo-service.test.ts` foi separado em criação (57), substituição (47), serviços compartilhados (54) e validação (56) linhas significativas, com fixtures comuns em `equipment-combo-test-fixtures.ts` (83). Os 5 testes direcionados e ESLint passaram; gate integrado após essa separação ainda pendente.

**Subfatia R-03 de contratos:** `contracts-service.characterization.test.ts` foi dividido em cinco contextos (84, 80, 69, 48 e 42 linhas significativas), com harness compartilhado (75) e dados de teste (45). Os 17 testes direcionados e ESLint passaram.

**Subfatias R-03 de caracterização concluídas:** `actions.characterization.test.ts` foi separado em 14 arquivos de teste (19–60 linhas significativas) e fixture (71); `billing-services.characterization.test.ts` em 12 arquivos (58–103) e harness/dados (88/50); `catalog-services.characterization.test.ts` em 18 arquivos (20–105) e harness/dados (70/46). Nenhuma asserção foi removida. Os testes direcionados de configurações, billing e catálogo passaram; a suíte completa passou com 122 arquivos e 509 testes, o typecheck e o ESLint direcionado dos novos arquivos também passaram.

**Verificação integrada atual:** `rtk pnpm run verificar` passou com 122 arquivos e 509 testes, typecheck e lint verdes, Knip sem achados e zero avisos (R-42 e R-48 resolvidos).

**Subfatias R-03 de produção:** `catalog-rules.ts`, `lead-rules.ts` e `hierarchy-rules.ts` foram divididos por responsabilidade, imports migrados sem barrels temporários, e `account-card/index.ts` reduzido a 13 linhas com reuso dos barrels de `forms/` e `modals/`. `transfer-section.tsx`, `company-create-form.tsx` e `ConsumerPortfolioTable.tsx` foram decompostos em componentes focados; os arquivos resultantes têm 21/82, 79/45 e 94/12 linhas significativas. Os 53 testes de domínio direcionados, ESLint e typecheck passaram. A verificação integrada deve ser repetida após este lote.

**Estado atual:** a Fatia 0 permanece em andamento. O inventário de testes acima de 120 linhas foi zerado, mas ainda restam 50 violações R-03 em `src/` e o limite de `scripts/seed-catalog.ts`; `eslint.config.mjs` ainda não aplica os limites STE-DEV 3.4.1 como erros. Não iniciar fatias funcionais; MFA continua fora do escopo.

### 9.7 Execução da Fatia 0 — alinhamento do gate e lotes de produção (2026-11-28)

**Gate ESLint alinhado à STE-DEV 3.4.1** (`eslint.config.mjs`), sem supressões globais: `max-lines` como **erro** (100 padrão; 80 em `**/server/*-action.ts`; 150 em `**/*-repository.ts`; 60 em `**/domain/*.ts`; 15 em `**/index.ts`; 120 em `**/*.test.ts`), `max-lines-per-function` promovido de aviso para erro, testes lineares (`complexity ≤ 5` + `no-restricted-syntax` para `if`/`switch`/laços) e `scripts/**` deixou de ser ignorado pelo lint. O backlog exposto foi de **81 erros em 49 arquivos**.

**Ambiente:** o gate precisa ser executado via Git Bash (`C:\Program Files\Git\bin\bash.exe`); o `bash` do `PATH` resolve para o WSL, que não enxerga `node` e derruba as etapas de tipos/lint/testes.

**Lotes concluídos (lint + `tsc` + testes direcionados verdes em cada lote):**

| Lote | Alterações | Resultado |
|---|---|---|
| Scripts | `seed-catalog.ts` dividido em orquestrador + `seed-catalog-products.ts` (25 identificadores `item` eliminados); `backfill-crm-license.ts` com `console.info`; `medir-linhas` removido | lint 0 erros |
| Testes lineares | `hierarchy/types.test.ts` (7 `if` → narrowing por ternário), `lead-rules.test.ts`, `distribution-computation.test.ts` e `gestor-portfolio-read.test.ts` (`?.` → `toMatchObject`) | 30 testes verdes |
| `server/authorize.ts` (110) | matriz RBAC extraída para `server/role-permissions.ts`; nenhum dos ~30 consumidores de `assertAuthorized` precisou mudar | 5 testes verdes |
| `manager-assets-service.ts` (140) | DTOs + `summarizeIntegratorAssets` em `integrator-assets-dto.ts`; 6 consumidores migrados | contratos/hierarquia verdes |
| `equipment-combo-item-service.ts` (133) | `combo-catalog-equipment-service.ts`, `combo-third-party-equipment-service.ts` e `CreatedComboEquipment` em `combo-types.ts` | 81 testes verdes |
| `access-state.ts` (127) | ciclo de bloqueio (`openBlock`/`releaseBlocks`) em `access-block-service.ts`; 2 consumidores migrados | billing/contracts verdes |
| `consumer-crm-service.ts` (142) | `enableCrmBaseLicense` em `consumer-crm-license-service.ts` | verdes |
| `equipment-batch-management-service.ts` (125) | `open-batch-creation-service.ts` e `equipment-batch-dispatch-service.ts`; 4 consumidores migrados | 86 testes verdes |
| `distribution-computation.ts` (100 → 60) | `distribution-gestor-lines.ts` e `distribution-fixed-actor-lines.ts`; orquestração mantida em `distribution-computation.ts` | `tsc` + 86 testes verdes |
| `login-action.ts` (171 → 80) | `login-attempt-service.ts` (mantido `processLoginAttempt`, renomeio é da Fatia 4) e `login-session-grant.ts` | `tsc` + 9 testes verdes |
| **Fatia 3** `product-full-service.ts` (381) | `product-price-sync-service.ts`, `product-company-link-sync-service.ts`, `product-participation-sync-service.ts`, `product-hardware-service-sync.ts`, `product-initial-participation-service.ts`, `product-full-create-service.ts`, `product-full-update-service.ts`; arquivo original removido e 6 consumidores + mock central migrados | 141 testes verdes |
| `participation-service.ts` (201) | `participation-create-service.ts`, `participation-approval-service.ts`, `participation-update-service.ts`, `participation-input-validation.ts`; 10 consumidores e mocks migrados | 141 testes verdes |
| `company-service.ts` (346) | 8 arquivos (criação, edição, vínculo, substituição, produto inline, repasses, insumos) | `tsc` + 141 testes verdes |
| `financeiro/dto.ts` (156) | tipos brutos do banco + serialização separados dos DTOs públicos | `tsc` + testes financeiros verdes |
| **`contracts-service.ts` (877)** | 15 módulos (escopo, leitura do painel, conta, ativos, S/N, serviços filhos, equipamento Não Khroma); arquivo removido; 9 consumidores + 5 testes migrados | ESLint 0 + `tsc` + 49 testes |
| **`hierarchy-service.ts` (774)** | 12 módulos (árvore, consultas, criação/edição de atores, carteira, atribuição, status, rotas DDD); 14 consumidores migrados; arquivo removido | ESLint 0 + `tsc` + 36 testes |
| **`distribution-service.ts` (444)** | 8 módulos (escopo, modelos, coleta, rascunhos, persistência, geração, transição, painel); 3 consumidores migrados; arquivo removido | ESLint 0 + `tsc` + 16 testes |
| **`consumer-charge-service.ts` (347)** | builder de linhas compartilhado + individual, conta do lote, lote e ciclo de vida; ação + 5 testes migrados; arquivo removido | `tsc` + 89 testes |
| **`lead-service.ts` (326)** | 5 módulos (ingestão pública, leitura, atribuição, delegação, rotas DDD); 5 consumidores migrados; arquivo removido | ESLint 0 + `tsc` + 15 testes |
| **`closing-report-service.ts` (205)** | linhas de licença, linhas de taxa, geração e emissão; ação + 2 testes migrados; arquivo removido | ESLint 0 + `tsc` + 89 testes |
| **`asaas-webhook-service.ts` (179)** | quitação e estorno em módulos próprios; orquestrador `processAsaasEvent` mantido no caminho original (o renomeio é da Fatia 4) | ESLint 0 + `tsc` + 89 testes |

| **7 dados/tipos** | `contracts/types.ts` (132) → `contract-enum-schemas` + `consumer-account-schemas` + `contract-item-schemas` + `non-khroma-equipment-schemas` (7 serviços e o teste dinâmico migrados; arquivo removido); `catalog/types.ts` (202) → 7 módulos por domínio de schema (14 serviços e 3 testes migrados; removido); `catalog-seed-data.ts` (338) → definições, listas de serviço e 4 famílias de produto com orquestrador no caminho original (3 scripts e o teste intactos); `configuracoes/dto.ts` (289) → tipos públicos mantidos em `dto.ts` (50+ importadores intactos) + `raw-catalog-types.ts` + `catalog-dto-mappers.ts` + `catalog-serialization.ts` (`page.tsx` migrado); `consumidores/dto.ts` (234) → padrão `financeiro` (`raw-panel-types.ts`, `asset/account/panel-serialization.ts`; `page.tsx` migrado); `consumidores/actions.ts` (200) → 4 módulos de server action (conta, vínculo/status, edição/remoção e Não Khroma) com 8 consumidores migrados e arquivo removido; `types/account-card.ts` (119) → estados/formulários mantidos + `account-card-props.ts` com 10 importadores e o barrel migrados | ESLint 0 + `tsc` + testes por lote (45/114/27/4) |
| **16 componentes UI** | sub-componentes puros colocalizados sem alterar JSX/JS: `team-section`, `custody-assign-section`, `gestor-overview`, `sidebar` (3 módulos de navegação), `consumer-create-fields`, `AccountAssetsList`, `AssetRow`, `toggle-asset-button`, `faturamento/sections` (3 tabelas + formatação, 2 páginas migradas sem barrel), `financeiro/report-section`, `design-system/modal` (cabeçalho + descarte) e os 5 forms de `consumidores` — **`CatalogAssetForm` (414) partido em 10 módulos com remoção do `/* eslint-disable complexity, max-lines-per-function */`** | ESLint 0 + `tsc` + suíte completa |

**Resultado final:** backlog R-03 de **81 → 0 erros** em todo o repositório (zero erros e zero avisos de `max-lines`, `id-denylist`, `no-console`, `complexity`, `no-restricted-syntax`); nenhum `eslint-disable` novo (e o único pré-existente, o de `CatalogAssetForm.tsx`, foi removido); nenhum `@ts-ignore` ou `ste-exception`. `pnpm run verificar` via Git Bash: **STE-DEV VERDE (0 avisos)** — 122 arquivos, 509 testes, `tsc`, ESLint e knip (R-48) limpos; dois `export type` sem consumidor (`LoginAttemptOutcome`, `AccessBlockInput`) ajustados para uso interno.

`pnpm run deps:check`: as **9 violações pré-existentes no HEAD** (`6 × ui-direct-database-violation`, `2 × domain-purity-violation` por `import type` de `@prisma/client` e `1 × no-circular-dependencies` em `rotas-ddd`) foram resolvidas por decisão do usuário no mesmo ciclo — enums de status espelhando `schema.prisma` declarados no domínio (`equipment/domain/equipment-status.ts` e `equipment/domain/request-status.ts`, no padrão de `ACCOUNT_KINDS`/`ASSET_STATUSES`) com 8 consumidores de UI/domínio migrados, e `PartnerOption` extraído para `rotas-ddd/partner-option.ts` quebrando o ciclo `fields ↔ form`. Resultado: **781 módulos / 2750 dependências, zero violações**; a coerência com o schema fica garantida pelo `tsc` nos pontos em que o Prisma alimenta os DTOs.

**Pendente:** nenhum para a Fatia 0 — R-03 zerado, gate `verificar` e `deps:check` verdes.

### 9.8 Execução da Fatia 4 — renomeação de `process*` para verbos canônicos (2026-11-28)

| Identificador Original | Identificador Canônico | Módulo de Origem | Consumidores Migrados | Validação |
|---|---|---|---|---|
| `processAsaasEvent` | `applyAsaasEvent` | `src/modules/billing/server/asaas-webhook-service.ts` | `/api/webhooks/asaas/route.ts` + 2 testes de caracterização renomeados para `billing-08-applyAsaasEvent-{1,2}.test.ts` | ESLint 0 + `tsc` + vitest verde |
| `processRmaReplacement` | `executeRmaReplacement` | `src/modules/equipment/server/equipment-service.ts` | `equipment-service.test.ts` | ESLint 0 + `tsc` + vitest verde |
| `processLoginAttempt` | `authenticateUser` | `src/modules/auth/server/login-attempt-service.ts` | `src/modules/auth/server/login-action.ts` | ESLint 0 + `tsc` + vitest verde |

**Decisão Dev Solo — Fatia 1:** Redis e Upstash KV descartados; rate limiter em memória (`src/server/rate-limit.ts`) mantido e validado para instância única (R-36, SB-10).

**Resultado final:** 0 termos vagos (`process*`) restantes em `src/`. Gate `tsc`, `lint` e `test` 100% verde.

### 9.9 Conclusão das dívidas P3 e encerramento do plano (2026-11-28)

- **Fatia 6 (Sanitização de fórmulas CSV/XLSX):** Auditoria em `src/` confirmou zero rotinas de exportação de planilhas. Requisito dispensado para evitar código morto (R-48).
- **Fatia 7 (Seed automatizado):** Seed da operadora e catálogo decompostos e orquestrados (`prisma/seed.ts`, `scripts/seed-catalog.ts`, `scripts/seed-companies.ts`, `scripts/seed-catalog-products.ts`), todos abaixo do limite de 100 linhas R-03.
- **Fatia 8 (Textos legais):** Rotas `/privacidade` e `/termos` ativas com `LegalDraftNotice`.

---

## 10. Veredito Final do Plano de Refatoração

**PLANO DE REFATORAÇÃO CONCLUÍDO (100% DAS FATIAS PROCESSADAS / VALIDADAS):**
- **Backlog R-03:** 81 → 0 violações em todo o repositório.
- **Backlog R-02:** 0 termos vagos (`process*`) restantes em código de produção.
- **Dependências (`deps:check`):** 9 violações pré-existentes resolvidas; zero violações em 781 módulos e 2.750 dependências.
- **Portão STE-DEV (`scripts/verificar.sh`):** VERDE (0 avisos) com 122 arquivos e 509 testes passando, `tsc` estrito e `knip` (R-48) limpos.
- **Zero exceções artificiais:** nenhum `eslint-disable`, `@ts-ignore` ou diretiva de bypass adicionada.

**Última atualização:** 2026-11-28 — Plano de Refatoração encerrado com 100% de conformidade STE-DEV 3.4.1.