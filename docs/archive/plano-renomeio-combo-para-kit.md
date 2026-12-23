# Plano de Renomeio — "Combo" → "Kit"

> **Status:** Fase 3 concluída e validada via STE-DEV (`migration zero` comprovada via `prisma migrate diff`).
> **Escopo aprovado:** visível + código, **sem banco** (`migration zero` comprovada via `prisma migrate diff`).
> **Data da análise:** 08/12/2026 (HEAD `acf719a`, working tree limpa).
> **Fonte:** 4 mapeamentos completos (frontend/telas, backend/APIs, banco, fluxo de requisição) + auditoria EGM/STE-DEV 3.4.1.

---

## 1. Contexto e achado central

A interface **já não exibe "Combo" em lugar nenhum**: `docs/glossario.md:86,166` registra a
padronização anterior **"Combo" → "Personalização"** em toda a UI, mantendo os identificadores
`isCombo`/`EquipmentCombo` no código. Portanto, renomear para **"Kit"** significa:

- **(a) Visível:** substituir o termo vigente **"Personalização"** (~40 strings) + resíduos
  literais com "combo" (1 mensagem de erro + valores crus de auditoria);
- **(b) Código:** renomear identificadores `combo`/`Combo` (~100 arquivos, 47 com "combo" no nome);
- **(c) Banco:** **FORA DO ESCOPO** — tabelas/colunas/índices/FKs/policies RLS permanecem.

**"Kit" não gera conflito de identificador nem de domínio:** a única ocorrência prévia no código é `src/modules/catalog/catalog-seed-service-products.ts:12` (`name: 'CRM ( Financeiro, Kit MTK, Suporte, Treinamento)'`), produto distinto no catálogo.

> ⚠️ **Alerta de falso positivo (`Personalização`):** `src/modules/catalog/catalog-seed-service-products.ts:26` define `KMS-0101 — 'Personalização de APP'` (serviço oficial de software do catálogo). **NÃO alterar** esta ocorrência — não se trata de Kit de hardware.

### Números do escopo

- **609 linhas** com "combo" em arquivos versionados: 376 `.ts`, 174 `.tsx`, 25 `.md`, 23 `.sql`, 11 `.prisma`
- **47 arquivos** com "combo" no nome (44 em `src/`, 3 migrations)
- **100 arquivos** com ocorrência no código (84 em `src/`: 65 código + 19 testes)
- **Zero** ocorrências em: `src/app/api/**` (REST), webhooks (Asaas), outbox/notificações,
  e-mails, jobs/cron, n8n, `scripts/**`, seeds

### Matriz de risco

| Camada | O que é "Combo" hoje | Risco |
|---|---|---|
| **(a) Visível** | Na verdade é **"Personalização"** + 1 erro residual + auditoria crus | 🟢 Baixo |
| **(b) Código** | ~100 arquivos, 47 nomes de arquivo, 19 testes, contratos FormData/DTO | 🟡 Médio (volume alto, profundidade baixa) |
| **(c) Banco** | tabela `equipment_combos`, 4 colunas, FKs, índices, 4 policies RLS | 🔴 Alto (fora do escopo) |

---

## Passo 0 — Pré-requisitos STE-DEV e Decisões Fechadas (R-15, R-01, R-25)

1. **Baseline verde obrigatória (R-15):** executar `rtk tsc`, `rtk lint` e `rtk test` e confirmar suíte 100% verde **antes** da primeira edição.
2. **Glossário primeiro (R-01):** atualizar `docs/glossario.md:86,166` (`combo`/`Personalização` → `Kit`) **antes** de qualquer alteração de código.
3. **Decisões R-25 fechadas pelo Dev Solo:**
   - **`/painel/auditoria` (`src/app/painel/auditoria/page.tsx`):** mapear valores crus (`CREATE_EQUIPMENT_COMBO`, `CREATE_EQUIPMENT_KIT`, `REPLACE_COMBO_EQUIPMENT`, `REPLACE_KIT_EQUIPMENT`, `EquipmentCombo`, `EquipmentKit`) na UI via **módulo auxiliar dedicado** (ex.: `src/app/painel/auditoria/audit-labels.ts`), preservando o teto R-03 de 100 linhas em `page.tsx` (~88 linhas atuais).
   - **Nome padrão do Kit (`EquipmentComboForm.tsx:34`):** `'Kit de equipamentos'`.
   - **`src/design-system/copy/terms.ts` (`UI_TERMS`, zero imports em `src/` e `docs/`):** remover como código morto em commit isolado `chore(clean)` (R-48).
   - **Histórico de `audit_logs`:** **definitivamente sem backfill** (convivência de valores antigos e novos, ambos formatados na UI pelo módulo auxiliar).

---

## 2. Fase 1 — Visível (UI + mensagens) 🟢

**Decisão de nomenclatura:** "Kit" substitui o termo vigente **"Personalização"** na interface.

### 2.1 Resíduo literal "combo"

| Ponto | Ação |
|---|---|
| `src/modules/equipment/server/equipment-receipt-service.ts:27,30` — `'Componentes acoplados devem ser conferidos junto à personalização principal.'` e `'Personalizações devem ser recebidas via conferência de seriais do combo.'` (toast em `/painel/equipamentos` e `/painel/distribuicao`) | Trocar `"personalização"`/`"combo"` → `"kit"` e **atualizar** `equipment-receipt-return.test.ts:35` (`rejects.toThrow('conferência de seriais do combo')`) |
| `src/app/painel/auditoria/page.tsx:64,68,73` exibe `CREATE_EQUIPMENT_COMBO` / `REPLACE_COMBO_EQUIPMENT` / `EquipmentCombo` crus (perfil SUPORTE) | **Não** alterar histórico de `audit_logs`; **mapear na UI via módulo auxiliar dedicado** (ex.: `audit-labels.ts`, respeitando R-03) para formatar valores antigos e novos |

### 2.2 Strings "Personalização" → "Kit" (~40)

**Integrador — `/painel/equipamentos`:**
- `RequestEquipmentModal.tsx:49` — `"📦 Solicitar Nova Remessa / Personalização"`
- `ComboRequestFields.tsx:26,34,47,59,74` — checkbox `"🛠️ Solicitar Montado como Personalização"`, campos cliente/câmera/qtd, dica de montagem
- `IntegratorRequestsCard.tsx:27,57,67` — botão `+ Solicitar Equipamentos / Personalização`, `"👤 Atendimento:"`, badge `PERSONALIZAÇÃO (+N Câms)`
- `IntegratorInTransitCard.tsx:36` — texto de trânsito
- `InTransitEquipmentRow.tsx:22,33` — badge `"📦 Personalização (N câmeras)"`, botão `"🔍 Conferir Personalização"`
- `ComboReceiptVerificationModal.tsx:39,40,68,91` — títulos/estados da conferência

**Gestor Distribuidor — `/painel/distribuicao`:**
- `DistributorRequestsCard.tsx:45,48,62` — `"4. Solicitações de Remessa & Personalizações dos seus Integradores"` etc.
- `RequestRowAction.tsx:33,36` — `"🛠️ Montar Personalização"` vs `"Atender"`, tooltip
- `RequestTableRow.tsx:49,59` — `"👤 Cliente:"`, badge `PERSONALIZAÇÃO (+N Câms)`
- `RequestHistorySection.tsx:46` — `"👤 Cliente:"` no histórico
- `AssembleComboCard.tsx:21,25,35` — `"Montagem de Personalização Plug & Play"`, botão `+ Montar Nova Personalização`
- `AssembleComboModal.tsx:45,46,53-55,70,78,87,95` — título `"📦 Montar & Despachar Personalização"`, passos, estados de loading
- `AssembleComboComponentList.tsx:19` — estado vazio

**Integrador/FUNCIONARIO — `/painel/consumidores`:**
- `link-asset-modal-body.tsx:66` — aba `label: 'Personalização persistente'`
- `EquipmentComboForm.tsx:34,95` — nome default `'Personalização de equipamentos'` → **`'Kit de equipamentos'`**, botão `"Criar personalização"` → `"Criar kit"`
- `combo-configuration.tsx:40,78` — label `"Nome da personalização"`, botão `+ Adicionar equipamento à personalização`
- `ComboServicesSelector.tsx:51,57,60` — legendas de serviços compartilhados
- `combo-price-summary.tsx:56` — resumo de preço
- `AccountAssetsList.tsx:65,78` — `"Personalização — {nome}"`, `"Serviços da personalização"`
- `ReplaceEquipmentModal.tsx:55,87` — descrição do modal de substituição

**Toasts/erros de servidor (~30 mensagens):**
- `src/modules/equipment/domain/combo-rules.ts:21`, `combo-request-rules.ts:20,24,28`
- `src/modules/equipment/server/equipment-combo-assembly-validation.ts:28,33,35,40`
- `src/modules/equipment/server/equipment-combo-receipt-service.ts:23,26,33,42,55`
- `src/modules/equipment/server/equipment-receipt-service.ts:27,30`
- `src/modules/equipment/server/equipment-suporte-request-loader.ts:16`
- `src/modules/equipment/server/combo-actions.ts:37,40,63,66`
- `src/modules/equipment/server/equipment-request-actions.ts:19`
- `src/modules/contracts/server/equipment-combo-service.ts:21`, `equipment-replacement-service.ts:37`,
  `contract-item-enable-validation.ts:54,55`, `contract-item-serial-service.ts:31,32`,
  `equipment-combo-shared-services.ts:40`, `contract-item-enable-validation.ts`
- `src/modules/contracts/combo-types.ts:8,60` (mensagens Zod)
- `src/app/painel/consumidores/combo-actions.ts:45,65`

- **JSDocs com `"personalização"` (incluir no rename de comentários):**
  - `src/modules/contracts/server/equipment-combo-item-service.ts:9`
  - `src/modules/contracts/server/combo-equipment-request-service.ts:12`
  - `src/app/painel/consumidores/components/account-card/forms/combo-stock-availability.ts:16`
- **Copy centralizada (`UI_TERMS`):** `src/design-system/copy/terms.ts` — removido como código morto em commit isolado `chore(clean)` (R-48, decisão fechada no Passo 0).

> ⚠️ Renomear mensagens exige atualizar os **testes** que fazem `rejects.toThrow`:
> `equipment-combo-service-validation.test.ts:31`, `combo-shared-service-guard.test.ts:25`,
> `equipment-receipt-return.test.ts:35`, `equipment-suporte-dispatch-service.test.ts:111`.

### 2.3 Dados gerados pelo sistema (novos registros apenas)

| Ponto | Ação |
|---|---|
| `combo-equipment-request-service.ts:105` — `notes: 'Solicitação automática da personalização "${comboName}"'` | Trocar termo em **novos** registros; **não** reescrever `notes` existentes |
| `equipment-combo-assembly-service.ts:72,82` — ledger `reason` e `responseNotes` | Idem |
| `equipment-combo-receipt-service.ts:66` — `reason: 'Conferência e aceite de personalização pelo Integrador'` | Idem |
| `equipment-combo-shared-services.ts:46` — `description` do `ContractItem` (`Serviço ${service.name} (${input.comboName})`) | **Sem literal `"personalização"`:** interpola `input.comboName` (herda `'Kit de equipamentos'` automaticamente quando usado o default) |

### 2.4 Documentação

- **`docs/glossario.md:86,166`** — executado no **Passo 0** (antes do código, R-01): reescrever a regra de Termos Proibidos (`combo`/`Personalização` → **`Kit`**).
- **`docs/ste-dev.md`** (R-26) — registrar a mudança de terminologia para **"Kit"** e a convivência histórica em `audit_logs` (sem backfill).
- `docs/FLUXO_USUARIO.md:322`, `docs/PRD.md:268-280`, `docs/ESQUEMA_BANCO.md` (linhas de UI),
  `docs/TRD.md` — atualizar.
- **Não** tocar `docs/plano-refatoracao.md` (histórico datado).

---

## 3. Fase 2 — Código (identificadores `combo` → `kit`) 🟡

**Ordem segura (4 blocos, cada um com gates).**

### Bloco 1 — Prisma + consumidores do Prisma Client (juntos, migration ZERO)

- `model EquipmentCombo → EquipmentKit` (mantém `@@map("equipment_combos")`)
- `equipmentComboId → equipmentKitId` (mantém `@map("equipment_combo_id")`)
- `isCombo → isKit` (mantém `@map("is_combo")`)
- `comboCamerasCount → kitCamerasCount` (mantém `@map("combo_cameras_count")`)
- `comboCameraProductId → kitCameraProductId` (mantém `@map("combo_camera_product_id")`)
- `equipmentCombos → equipmentKits` (campo de navegação em `ConsumerAccount`, `schema.prisma:407`)
- `comboCameraProduct → kitCameraProduct` (`EquipmentRequest`, `schema.prisma:1134`)
- `comboCameraEquipmentRequests → kitCameraEquipmentRequests` (`Product`, `schema.prisma:222`)
- `equipmentCombo → equipmentKit` (`ContractItem`, `schema.prisma:474`)
- `@@index([equipmentComboId]) → @@index([equipmentKitId])` (`ContractItem`, `schema.prisma:481`)
- relação `"ComboCameraProduct" → "KitCameraProduct"` **nos dois lados simultaneamente**
  (`schema.prisma:222` e `:1134`) — senão `prisma validate` falha
- **Atualização conjunta obrigatória:** renomear no mesmo bloco **todos os consumidores dos tipos gerados pelo Prisma Client** (incluindo `equipment-request-escalation-service.ts:63`, `integrator-panel-read-service.ts:25` e `eligible-license-items.ts:6,18,23`) para que `rtk tsc` e `rtk test` fechem verdes após o Bloco 1.
- **Nenhuma migration** — o banco permanece com os nomes antigos via `@map`/`@@map`, comprovado por `prisma migrate diff --exit-code`.

### Bloco 2 — Contratos de payload em bloco (servidor + cliente juntos)

Renomear um lado só = quebra silenciosa. Em conjunto:

- **FormData:** `isCombo`, `comboCamerasCount`, `comboCameraProductId`
  (`ComboRequestFields.tsx:28,36,49,64` ↔ `equipment-request-actions.ts:33-47`)
- **DTOs:** `equipamentos/types.ts:13-16,25`, `consumidores/dto.ts:20-21`,
  `raw-panel-types.ts:32`, `asset-serialization.ts:26-27`, `panel-serialization.test.ts:19`
- **Zod/tipos:** `src/modules/contracts/combo-types.ts` (schemas, tipos, mensagens)
- **Estado de UI:** `activeTab: 'combo' | ...` → `'kit'`
  (`account-card.ts:28`, `useLinkAssetModal.ts:7`, `link-asset-modal-body.tsx:66`,
  `link-asset-tab-content.tsx:39`)

### Bloco 3 — Nomes de arquivo, componentes, props, ids, JSDoc

- **47 arquivos com "combo" no nome**, entre eles:
  - UI: `ComboRequestFields.tsx`, `ComboReceiptVerificationModal.tsx`,
    `AssembleComboCard/Modal/ComponentList.tsx`, `EquipmentComboForm.tsx`,
    `ComboEquipmentEditor.tsx`, `ComboEquipmentDraft.ts`, `ComboServicesSelector.tsx`,
    `combo-configuration.tsx`, `combo-kind-toggle.tsx`, `combo-price-summary.tsx`,
    `combo-pricing.ts(+test)`, `combo-stock-availability.ts(+test)`,
    `consumidores/combo-actions.ts`
  - Backend: `src/modules/contracts/combo-types.ts`, `combo-catalog-equipment-service.ts`,
    `combo-equipment-request-service.ts`, `combo-third-party-equipment-service.ts`,
    `combo-shared-service-guard.test.ts`, `equipment-combo-*.ts`,
    `src/modules/equipment/combo-actions.ts`, `domain/combo-types.ts`,
    `domain/combo-rules.ts(+test)`, `domain/combo-request-rules.ts(+test)`,
    `server/equipment-combo-assembly-service.ts`, `-validation.ts`, `-receipt-service.ts`
- **Props/estados:** `isCombo`, `onFulfillCombo`, `comboTarget`, `onCloseCombo`,
  `selectedCombo`, `renderedCombos`, `ComboActionState`, `ComboEquipmentDraft`, etc.
- **Ids HTML:** `combo-consumer`, `combo-cam-prod`, `combo-cams-count`, `combo-integrator`,
  `combo-totem`, `combo-name-${accountId}`, `combo-${accountId}-${index}`
- **Comentários JSDoc** (5): `link-asset-tab-content.tsx:11`, `link-asset-modal-body.tsx:9`,
  `combo-configuration.tsx:24`, `combo-price-summary.tsx:6`, `contracts/combo-types.ts:74`

### Bloco 4 — Auditoria nova (definitivamente sem backfill do histórico)

- `equipment-combo-service.ts:56-57` — `CREATE_EQUIPMENT_COMBO → CREATE_EQUIPMENT_KIT`,
  `entityType: 'EquipmentCombo' → 'EquipmentKit'`
- `equipment-replacement-service.ts:77-78` — `REPLACE_COMBO_EQUIPMENT → REPLACE_KIT_EQUIPMENT`,
  `entityType: 'EquipmentCombo' → 'EquipmentKit'`
- **Sem backfill em `audit_logs`** (decisão fechada R-25): linhas históricas antigas e linhas novas convivem no banco e são ambas traduzidas na UI de `/painel/auditoria` via módulo auxiliar (`audit-labels.ts`).

### Testes

- **19 arquivos** de teste com "combo" + fixtures (`equipment-combo-test-fixtures.ts`)
- **4 `rejects.toThrow`** em mensagens (já listados na Fase 1)

### Limites R-03 e proibição de bypass (`eslint.config.mjs`)

- **Proibido adicionar** `eslint-disable`, `@ts-ignore`, `@ts-expect-error` ou `ste-exception`.
- **Arquivos no teto (atenção redobrada ao editar para não estourar `max-lines`):**

| Arquivo | Linhas sig. | Teto R-03 | Cuidado obrigatório |
|---|---:|---:|---|
| `src/app/painel/equipamentos/components/IntegratorInTransitCard.tsx` | ~99 | 100 | Margem de 1 linha — não introduzir quebras extras |
| `src/app/painel/distribuicao/components/DistributorView.tsx` | ~98 | 100 | Margem de 2 linhas |
| `src/app/painel/distribuicao/components/DistributorRequestsCard.tsx` | ~97 | 100 | Margem de 3 linhas |
| `src/modules/contracts/server/combo-equipment-request-service.ts` | ~95 | 100 | Margem de 5 linhas |
| `src/app/painel/auditoria/page.tsx` | ~88 | 100 | Extrair labels para módulo auxiliar (`audit-labels.ts`) — nunca inline |
| `src/app/painel/consumidores/components/account-card/forms/combo-pricing.test.ts` | ~115 | 120 | Margem de 5 linhas |

### Gates de validação (com `rtk` e portões STE-DEV)

**Após cada bloco:**
1. `npx prisma validate` + `npx prisma generate` (no **Bloco 1**, incluir obrigatoriamente `npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --exit-code` para provar migration zero)
2. `rtk tsc` (`pnpm typecheck`)
3. `rtk lint` (`pnpm lint`)
4. `rtk test` (`pnpm test` — suíte completa 100% verde)

**Fechamento final (após último bloco):**
5. `pnpm deadcode` (`knip` — R-48)
6. `pnpm deps:check` (`depcruise`)
7. `pnpm verificar` (`scripts/verificar.sh --trilha sistema`)
8. Smoke manual do fluxo por perfil (seção 5)

---

## 4. Explicitamente FORA do escopo

- Tabelas, colunas, índices, FKs e **policies RLS** do banco (`equipment_combos`,
  `is_combo`, `combo_cameras_count`, `combo_camera_product_id`, `equipment_combo_id`,
  4 policies `equipment_combos_*`)
- Migrations antigas (f16/f19/f20) — **nunca** renomear/editar (quebra `_prisma_migrations`)
- `audit_logs` já gravado (sem backfill)
- Textos digitados pelo usuário (`equipment_combos.name`, `notes` existentes)
- `scripts/**` e seeds (zero ocorrências)
- `src/app/api/**`, webhooks, outbox, notificações, jobs (zero ocorrências)
- `docs/plano-refatoracao.md` (histórico datado)

> ⚠️ **Alerta permanente:** se algum dia o escopo incluir o banco, o Prisma **não detecta
> renome** — diff automático geraria `DROP TABLE equipment_combos` + `CREATE` → **perda de
> dados**. Exige migration manual com `ALTER ... RENAME` (tabela → colunas → constraints →
> índices → policies RLS), deploy único código+migration, em prod **e** `khroma_db_test`.

---

## 5. Validação manual do fluxo Integrador ⇄ Gestor ⇄ Suporte (pós-rename)

```
ETAPA 0  INTEGRADOR cria Kit (/painel/consumidores)
ETAPA 1  INTEGRADOR solicita remessa montada (/painel/equipamentos → modal)
         validação 1..8 câmeras + cliente + modelo
ETAPA 2  GESTOR vê pendentes (/painel/distribuicao)  [SUPORTE vê todas]
         isCombo → botão "🛠️ Montar Kit" (senão "Atender")
         Suporte: mesmo componente, SEM onFulfillCombo → botão desabilitado
ETAPA 3  Atender comum (FulfillRequestModal) — sem lógica de kit
ETAPA 3B MONTAGEM do kit (GESTOR; SUPORTE pula carteira em /distribuicao)
         contagem exata de câmeras + modelo exato → EM_TRANSITO_INTEGRADOR
ETAPA 4  SUPORTE despacha estoque próprio (/painel/estoque) — kit BLOQUEADO
ETAPA 5  GESTOR confere recebimento (item avulso, sem badge)
ETAPA 6  INTEGRADOR confere seriais ("🔍 Conferir Kit") → CONSIGNADO
         (lote comum NÃO inclui o kit)
ETAPA 7  Instalação/vínculo ao contrato — componente não instala avulso
ETAPA 8  Escalonamento Gestor Distribuidor → Suporte Central — solicita apenas o hardware pai (ver P2); ao despachar, reabre o pedido original (`originRequestId`) preservando o Kit para o Gestor montar
```

Checklist:
1. Integrador: criar Kit (aba, membros, serviços) → solicitar remessa montada (validações).
2. Gestor: ver badge → **Montar Kit** (contagem/modelo) → despacho → recebimento.
3. Integrador: conferir no trânsito → consignação → S/N → substituição.
4. Suporte: `/painel/estoque` (bloqueio), `/painel/distribuicao` (montagem — ver P4),
   `/painel/auditoria` (valores de ação), erro de recebimento avulso.
5. Reversões: recusa, devolução atômica pai+câmeras, faturamento de serviço compartilhado.

---

## 6. Pendências de negócio (registradas, FORA do rename)

| # | Pendência | Onde | Impacto |
|---|---|---|---|
| **P1** | `createGroupedEquipmentRequestsForCombo` cria requisições com **`isCombo = false`** → aparecem ao gestor como pedido comum, sem fluxo de montagem | `src/modules/contracts/server/combo-equipment-request-service.ts:67,97` | Provável bug: setar `isCombo=true` (e exigir montagem) ou documentar como intencional |
| **P2** | Escalonamento **Gestor Distribuidor → Suporte Central** não copia `isCombo`/câmeras/cliente para o pedido escalonado; ao despachar, `reopenEscalatedOriginRequest` reabre o pedido original com os dados do Kit, porém o Suporte recebe pedido apenas do hardware pai (sem gerar reposição das câmeras; propagar `isCombo=true` ao Suporte **quebraria** `equipment-suporte-request-loader.ts:16`) | `equipment-request-escalation-service.ts:17,49-59,63` e `equipment-suporte-request-loader.ts:16,21-36` | Decidir se o escalonamento deve gerar pedido avulso complementar para as câmeras ou bloquear escalonamento de Kit |
| **P3** | Câmeras acopladas **nunca recebem `INSTALADO`** (só o pai) — permanecem `CONSIGNADO_INTEGRADOR` | `contract-inventory-sync.ts` não trata `bundleComponents` | Inconsistência de status/custódia |
| **P4** | Suporte **bloqueado** de montar em `/painel/estoque` mas **liberado** em `/painel/distribuicao` (checks de carteira pulados p/ SUPORTE) | `equipment-suporte-request-loader.ts:16` vs `equipment-combo-assembly-validation.ts:30,56,73` | Definir se é regra (Suporte pode montar) ou brecha |
| **P5** | Doc cita rota inexistente `/painel/equipamentos/solicitacoes/novo` | `docs/FLUXO_USUARIO.md:322` | Corrigir doc (a criação é por modal) |

---

## 7. Estimativa de esforço

| Fase | Volume | Risco |
|---|---|---|
| Fase 1 — visível | ~40–50 strings + 4 testes + docs | 🟢 Baixo |
| Fase 2 — código | ~100 arquivos (refactor mecânico), **0 migration** | 🟡 Médio (volume) |
| Parte B — pendências | 5 itens independentes | Independentemente do rename |

Não afetada: API REST, webhooks, e-mails, jobs, seeds, banco de dados.
