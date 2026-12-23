# Especificação Revisada (Elephant-Goldfish v2) — 8 Itens (Suporte/Estoque · Gestor · Integrador)

> **Status:** Especificação final revisada (Elephant-Goldfish — Rodadas 1 e 2 incorporadas; **nenhum código alterado**).
> **Data:** 09/12/2026.
> **Governança:** STE-DEV 3.4.1 (`eslint.config.mjs`, `dependency-cruiser.cjs`).
> **Origem:** Levantamento de pendências (Suporte, Gestor, Integrador/PainelConsumidores) + Auditorias Goldfish R1 e R2.

---

## 0. Decisões Fechadas (D1–D11) e Melhorias Aprovadas (M1–M5)

### Decisões de Arquitetura e Negócio

| # | Item | Decisão fechada |
|---|---|---|
| **D1** | 1a / 1b | `EquipmentBatch.code` mantido como chave única (**"Código do Lote"**). NF do fornecedor vira coluna separada: `supplierInvoiceNumber String? @map("supplier_invoice_number") @db.VarChar(100)`. |
| **D2** | 1c | Despacho em lote do Suporte com **sucesso parcial** (commit individual por pedido; ordenação prévia de `requestId`s antes de `lockEquipmentRequest` para evitar deadlock — R-47). |
| **D3** | 1d | Modelo novo `EquipmentDispatchDocument` (cabeçalho de remessa: 1 NF ↔ N movimentos/pedidos), com `ENABLE` + `FORCE ROW LEVEL SECURITY` e 4 policies (`support_all`, `system_all`, `tenant_select` por `issuer_org_id`/`recipient_org_id`, `tenant_insert` — R-24). |
| **D4** | 3a | Aglutinar por `productId` nas telas do integrador **e** nas linhas do boleto (`ChargeItem.quantity Int @default(1)` + tabela de vínculo explícito `ChargeItemContractItem (chargeItemId, contractItemId, organizationId)` com RLS `FOR ALL` e fallback legado para `ChargeItem.contractItemId`, preservando ativação e estorno exatos). |
| **D5** | 3b | Toggle **"Solicitar Ativação"** gera cobrança na **mesma transação (`tx`)** de `setAssetStatus` (sem transação aninhada), grava `AGUARDANDO_PAGAMENTO` e retorna `activationChargeId` real; licença só fica `ATIVO` após pagamento confirmado. Para **2º+ ativo**: se houver cobrança de ativação aberta com `boletoSentAt === null`, atualiza/recompõe essa cobrança (e seus `ChargeItemContractItem`); se já enviada (`boletoSentAt !== null`), gera cobrança complementar (sempre `split: 'SERVICO'`). Ao ligar hardware pai antes dos serviços (`groups.length === 0`), retorna `activationChargeId: null` sem erro. Corrigir `consumer-charge-emission-service.ts:51` para não zerar taxa Asaas em `split === 'SERVICO'`. |
| **D6** | 2b | Gestor atua como centro de distribuição; **somente o Integrador paga equipamentos (e boletos à Khroma)** — Gestor e Consumidor nunca recebem cobrança do Suporte. **Suporte → Integrador direto**: emite `ComodatoCharge` no despacho do Suporte contra `request.requesterOrgId`. **Suporte → Gestor (escalonado com `originRequestId`)**: emite `ComodatoCharge` no despacho do Suporte contra `originRequest.requesterOrgId` (acompanhando a NF de remessa). **Suporte → Gestor (estoque livre, `originRequestId === null`)**: sai só com NF de remessa; quando o Gestor despachar ao Integrador (`dispatchHardwareFromGestor` ou `assembleAndDispatchKit`), emite automaticamente `ComodatoCharge` contra `integratorOrgId` (com guarda de idempotência para não duplicar pedido já emitido pelo Suporte). |
| **D7** | 2b | Tabelas próprias **`ComodatoCharge`** (cabeçalho do comodato por pedido) + **`ComodatoInstallment`** (parcelas `1/N..N/N`, vencimento mensal, `status`, `asaasChargeId @unique` por parcela), isoladas de `Charge` (espelhando `ClosingReport` para B2B Suporte → Integrador). Índice único parcial em `comodato_charges(equipment_request_id)` (`WHERE equipment_request_id IS NOT NULL AND status <> 'CANCELADA' AND deleted_at IS NULL`) e RLS completa (`support_all`, `system_all`, `tenant_select`/`tenant_update` por `organization_id`/`manager_id` + **`FOR INSERT` para `GESTOR`** com `manager_id = current_organization_id`). Estender webhooks Asaas (`asaas-payment-application-service.ts` e `asaas-refund-application-service.ts`) para quitar/estornar `ComodatoInstallment` e atualizar status agregado de `ComodatoCharge` com `recordAudit`. |
| **D8** | 2b | Campo direto `equipmentPrice Decimal? @map("equipment_price") @db.Decimal(12, 2)` em `Product` + reaproveitamento de `Product.comodatoMonths` como nº de parcelas; formulário do catálogo do Suporte atualizado. |
| **D9** | 2b | Manter padrão simulado atual (`asaas_sim_${randomUUID()}`) nesta entrega, sem cliente HTTP externo. |
| **D10** | 2b | Remover `isHardware: true` tanto de `first-boleto-partition.ts` (modos `UNICO` e `split`) quanto de `filterEligibleLicenseItems` (`src/modules/billing/domain/eligible-license-items.ts`), mantendo hardware apenas como pré-requisito estrutural em `isKitSharedServiceEligible`. Equipamentos não-Khroma (`isThirdPartyHardware: true`) continuam sem `ComodatoCharge` e mantendo cobrança recorrente de seus serviços embarcados (`isHardware: false`). |
| **D11** | 3b | **Fronteira B2B vs B2C:** o 1º boleto de ativação de serviços (assim como `ComodatoCharge` e `ClosingReport`) é cobrado pela **Khroma (Suporte) ao Integrador** pelo valor gerado no sistema. Quanto o Integrador cobra do consumidor final é decisão exclusiva do Integrador, fora da gerência da Khroma. |

### Melhorias Aprovadas (M1–M5)

- **M1 — Separação B2B vs B2C em `/painel/financeiro`:**
  - Aba **"A Pagar à Khroma (Suporte)"**: `ComodatoCharge`/`ComodatoInstallment` + `ClosingReport` + 1º boleto de ativação B2B.
  - Aba **"Cobranças aos Meus Clientes"**: `Charge` recorrentes B2C.
- **M2 — Parcelas rastreáveis no comodato:** `ComodatoCharge` (cabeçalho) + `ComodatoInstallment` (`1/N..N/N`, vencimento mensal, status individual, `asaasChargeId @unique` por parcela), permitindo quitação e estorno por parcela no webhook Asaas.
- **M3 — Obrigatoriedade de preço e parcelas no hardware Khroma:** exigir `equipmentPrice > 0` e `comodatoMonths >= 1` no formulário/schema de `Product` quando `isHardware === true`, e validar antes do despacho.
- **M4 — Selo de transparência logística para o Gestor:** em `Em Trânsito` e `Solicitações de Remessa`, exibir junto à NF de remessa *"Boleto de comodato emitido ao Integrador"* (pedido escalonado) ou *"Boleto será emitido ao despachar ao Integrador"* (estoque livre).
- **M5 — Trava de domínio anti-cobrança indevida:** regra pura em `comodato-charge-rules.ts` garantindo que o pagador (`organizationId`) de qualquer `ComodatoCharge` seja obrigatoriamente uma organização Integradora (`isDistributor === false`).

---

## 1. Premissas STE-DEV 3.4.1 & Gate de Qualidade

- **Nomenclatura (R-02):** `eslint.config.mjs` proíbe identificadores na `id-denylist` (`item`, `info`, `thing`, `temp`, `tmp`, `doAction`, `handleData`, `processData`, `manageData`, `helper`, `helpers`, `utils`) e exige `id-length >= 2` (exceto `x`, `y`, `z`, `_`).
- **Limites de arquivo e complexidade (R-03):**
  - Padrão: **100 linhas** significativas por arquivo e por função; complexidade ciclomática **≤ 15** (meta de revisão ≤ 10).
  - Server actions (`**/server/*-action.ts`): **≤ 80 linhas** (atenção para ações novas seguirem este padrão ou `*-actions.ts` mantendo ≤ 80 por clareza).
  - Repositórios (`**/*-repository.ts`): **≤ 150 linhas**.
  - Domínio puro (`**/domain/*.ts`): **≤ 60 linhas**, zero import de React/Next/Prisma/`src/lib` (`dependency-cruiser.cjs`).
  - Barrel (`**/index.ts`): **≤ 15 linhas**.
  - Testes (`**/*.test.{ts,tsx}`): **≤ 120 linhas**, complexidade **≤ 5** (R-15/R-03 em `eslint.config.mjs`), estritamente lineares (sem `if`, `switch`, `for`, `while`).
- **Validação na borda (R-07):** `zod` (`^4.1.0`) obrigatório em todas as Server Actions novas ou alteradas (incluindo `equipment`, migrando validações manuais onde o arquivo for tocado).
- **RBAC + RLS (R-09 / R-24):** Toda nova tabela multi-tenant nasce com `ENABLE` + `FORCE ROW LEVEL SECURITY` e policies alinhadas a `executeTenantTransaction` (`app.current_scope`, `app.current_organization_id`).
- **Concorrência & Idempotência (R-47):** Ordenação determinística de IDs antes de locks em lote; índice único parcial em `comodato_charges(equipment_request_id)`.
- **Auditoria & Soft Delete (R-33 / R-34):** Campos `createdAt`, `updatedAt`, `createdBy`, `updatedBy`, `deletedAt` onde aplicável, e `recordAudit` em toda mutação de despacho, cobrança e webhook.
- **Portão de verificação (Economia de Tokens):** Toda validação é executada com `rtk`:
  - `rtk test` (baseline verde pré-refatoração e após cada fatia — R-15)
  - `rtk lint` (gate R-02/R-03/R-06/R-15)
  - `rtk tsc` (`tsc --noEmit`)
  - `pnpm deps:check` (`dependency-cruiser`)
  - Proibido adicionar `eslint-disable`, `@ts-ignore` ou `@ts-expect-error` sem aprovação expressa.

---

## 2. Fatiamento Prévio Obrigatório (STE-DEV R-03)

Os 17 arquivos abaixo já estão no limite ou com pouca folga e **devem ser fatiados antes de receber nova lógica**:

| # | Arquivo | Linhas sig. | Limite | Folga | Ação prévia de fatiamento |
|---:|---|---:|---:|---:|---|
| 1 | `src/modules/contracts/domain/bulk-enable-rules.ts` | 60 | 60 | 0 | Extrair regra de cobrança para `src/modules/contracts/domain/bulk-enable-charge-rules.ts` (≤ 60) |
| 2 | `src/modules/billing/domain/activation-workflow-rules.ts` | 55 | 60 | 5 | Criar `src/modules/billing/domain/activation-toggle-rules.ts` (≤ 60) e `src/modules/billing/domain/comodato-workflow-rules.ts` (≤ 60) |
| 3 | `src/app/painel/consumidores/components/account-card/AccountAssetsList.tsx` | 95 | 100 | 5 | Extrair `ProductAssetGroupRow.tsx` (≤ 100) + `group-assets-by-product.ts` (≤ 60) |
| 4 | `src/modules/billing/server/send-activation-boleto-service.ts` | 95 | 100 | 5 | Extrair validação/envio compartilhado para aceitar comodato/B2B em `boleto-dispatch-helper-service.ts` (≤ 100; evitar termo `helper` no nome → usar `boleto-send-shared-service.ts`) |
| 5 | `src/modules/billing/server/confirm-activation-payment-service.ts` | 94 | 100 | 6 | Extrair confirmação genérica de pagamento B2B se compartilhada com comodato |
| 6 | `src/modules/equipment/server/equipment-kit-assembly-service.ts` | 94 | 100 | 6 | Extrair emissão pós-despacho de comodato para `equipment-dispatch-post-hook.ts` (≤ 100) |
| 7 | `src/app/painel/estoque/components/BatchesListCard.tsx` | 92 | 100 | 8 | Extrair `BatchListRow.tsx` (≤ 100) antes de incluir coluna NF |
| 8 | `src/modules/equipment/server/equipment-suporte-dispatch-service.ts` | 92 | 100 | 8 | Extrair documento de remessa + comodato para `equipment-dispatch-post-hook.ts` (≤ 100) |
| 9 | `src/modules/equipment/domain/distributor-dispatch-rules.ts` | 52 | 60 | 8 | Criar `src/modules/equipment/domain/batch-dispatch-rules.ts` (≤ 60) |
| 10 | `src/modules/equipment/domain/batch-rules.ts` | 51 | 60 | 9 | Extrair `validateSupplierInvoiceNumber` em `src/modules/equipment/domain/supplier-invoice-rules.ts` (≤ 60) |
| 11 | `src/app/painel/estoque/components/DistributorOrderDispatchRow.tsx` | 89 | 100 | 11 | Extrair `BatchDispatchSelectionBar.tsx` (≤ 100) + `useBatchDispatchSelection.ts` (≤ 100) |
| 12 | `src/modules/billing/server/service-activation-service.ts` | 87 | 100 | 13 | Extrair resolvedor `charge-contract-items-resolver.ts` (≤ 80), compartilhado com `service-revocation-service.ts` |
| 13 | `src/app/painel/estoque/components/ManualDistributorDispatchForm.tsx` | 87 | 100 | 13 | Extrair `TransportInvoiceField.tsx` (≤ 80) |
| 14 | `src/modules/catalog/product-schemas.ts` | 87 | 100 | 13 | Extrair schema comercial/comodato para `src/modules/catalog/product-commercial-schema.ts` (≤ 60) |
| 15 | `src/modules/billing/server/consumer-charge-emission-service.ts` | 86 | 100 | 14 | Manter comodato isolado em `comodato-charge-service.ts` (≤ 100); apenas ajustar taxa na linha 51 |
| 16 | `src/app/painel/configuracoes/components/product-edit-commercial-fields.tsx` | 86 | 100 | 14 | Extrair `ProductEquipmentPriceField.tsx` (≤ 80) |
| 17 | `src/modules/catalog/server/product-full-update-service.ts` | 85 | 100 | 15 | Delegar validação/mapeamento de `equipmentPrice` para função auxiliar |

*(Além destes, `contract-item-status-service.ts` está em 79/100 e delegará a emissão na mesma `tx` para `src/modules/billing/server/activation-charge-tx-service.ts` ≤ 100; `charge-batch-account-service.ts` está em 80/100 e se beneficia automaticamente do filtro `filterEligibleLicenseItems` sem precisar crescer).*

---

## 3. Ordem de Execução e Dependências

```text
FASE A (sem dependências cruzadas pesadas)
  1b (NF fornecedor)  ──┐
  1a (label Código Lote)┴→ exibição conjunta em BatchListRow / BatchesListCard
  3a (agrupar por produto na UI + ChargeItem.quantity + ChargeItemContractItem + resolver)

FASE B (fluxos de pedido/lote)
  1c (despacho em lote parcial com Zod + lock ordenado) ──┐
  2a (agrupar solicitações no Gestor por kit/consumidor) ─┴→ reaproveita agrupamento do 3a

FASE C (documento fiscal de remessa)
  1d (EquipmentDispatchDocument com RLS + vínculo ao despacho individual, em lote e avulso)

FASE D (billing — maior risco; executar com suíte R-15 verde antes)
  3b (toggle gera/atualiza cobrança na mesma tx; ATIVO após pagamento confirmado; ajuste FEE)
  2b (Product.equipmentPrice obrigatório em hardware + ComodatoCharge/Installment com RLS +
      webhooks Asaas + remoção de isHardware das ativações e ciclos recorrentes/fechamento +
      separação B2B/B2C em /painel/financeiro + selos de transparência no Gestor)
```

---

# FASE A — Itens isolados e baixo risco

## Item 1b — Campo "NF de fornecedor" na entrada de lote

**Objetivo:** gravar a nota fiscal do fornecedor como atributo próprio do lote (`EquipmentBatch`), separado de `code`.

| Camada | Arquivo | Mudança |
|---|---|---|
| Schema | `prisma/schema.prisma` → `EquipmentBatch` | `supplierInvoiceNumber String? @map("supplier_invoice_number") @db.VarChar(100)` + `@@index([supplierInvoiceNumber])` |
| Migration | `prisma/migrations/YYYYMMDDHHMMSS_fNN_batch_supplier_invoice/migration.sql` | `ALTER TABLE equipment_batches ADD COLUMN supplier_invoice_number VARCHAR(100);` + índice |
| Domínio (novo) | `src/modules/equipment/domain/supplier-invoice-rules.ts` | `validateSupplierInvoiceNumber(raw)` (opcional; se preenchido: trim, máx. 100 chars, padrão alfanumérico/`/`/`-`) |
| Actions (R-07) | `src/modules/equipment/server/stock-actions.ts`, `src/modules/equipment/server/open-batch-actions.ts` | Parse Zod incluindo `supplierInvoiceNumber` a partir do `FormData` |
| Services | `src/modules/equipment/server/equipment-batch-management-service.ts`, `src/modules/equipment/server/open-batch-creation-service.ts` | Persistir `supplierInvoiceNumber` no `tx.equipmentBatch.create` |
| DTO/leitura | `src/app/painel/estoque/types.ts` (`BatchItemDto`), `src/modules/equipment/server/equipment-stock-read.ts` | Tipar e expor `supplierInvoiceNumber` |
| UI (fatiada) | `src/app/painel/estoque/components/CreateBatchHeaderInputs.tsx`, `BatchListRow.tsx` (extraído de `BatchesListCard.tsx`) | `<input name="supplierInvoiceNumber">` (label `"NF do Fornecedor"`, A11y R-13) + exibição na listagem |

**Testes:** `supplier-invoice-rules.test.ts` (vazio aceito, válido aceito, >100 chars rejeitado, caracteres inválidos rejeitados); testes de criação de lote fechado e lote aberto persistindo o campo.

---

## Item 1a — Modal "Entrada de Lote Multi-Produto": separar Código / Remessa / NF

**Decisão D1:** `code` permanece como chave única do lote e deixa de misturar conceitos.

| Camada | Arquivo | Mudança |
|---|---|---|
| UI | `src/app/painel/estoque/components/CreateBatchHeaderInputs.tsx` | Renomear label para **"Código do Lote"** e remover menção a "Remessa / NF" do placeholder; manter ao lado do novo campo `supplierInvoiceNumber` (1b) |
| UI | `src/app/painel/estoque/components/BatchesListCard.tsx` + `BatchListRow.tsx` | Separar cabeçalho `"Lote / NF"` em colunas **"Lote"** e **"NF Fornecedor"** |
| UI | `src/app/painel/estoque/components/ManualDistributorDispatchForm.tsx`, `DistributorOrderDispatchRow.tsx` | Exibir `Lote: {code} · NF {supplierInvoiceNumber}` (quando houver NF) |
| Validação | `src/modules/equipment/domain/batch-rules.ts`, `open-batch-rules.ts` | Manter mínimo de 3 caracteres em `code`; rejeitar `code` puramente numérico para evitar confusão com número de NF |

**Nota de dados históricos:** NFs eventualmente digitadas em `code` no passado permanecem intocadas (qualquer saneamento de histórico é script separado sob revisão explícita).

---

## Item 3a — Aglutinar por produto na mesma linha (Integrador + Boleto)

**Decisões D4 e R-15:** apresentação agregada por `productId` nas telas e 1 `ChargeItem` por produto no boleto, mantendo granularidade unitária de `ContractItem` e vínculo exato via `ChargeItemContractItem`.

### Schema (novo + alteração)

```prisma
// Em ChargeItem (prisma/schema.prisma):
quantity Int @default(1) @map("quantity")
contractItemLinks ChargeItemContractItem[]

model ChargeItemContractItem {
  id             String   @id @default(uuid()) @db.Uuid
  organizationId String   @map("organization_id") @db.Uuid
  chargeItemId   String   @map("charge_item_id") @db.Uuid
  contractItemId String   @map("contract_item_id") @db.Uuid
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  chargeItem   ChargeItem   @relation(fields: [chargeItemId], references: [id], onDelete: Cascade)
  contractItem ContractItem @relation(fields: [contractItemId], references: [id], onDelete: Restrict)

  @@unique([chargeItemId, contractItemId])
  @@index([organizationId])
  @@index([contractItemId])
  @@map("charge_item_contract_items")
}
```

- **RLS (R-24) na migration:** `ENABLE` + `FORCE ROW LEVEL SECURITY` em `charge_item_contract_items` com policies `support_all`, `system_all`, `tenant_isolation` (`FOR ALL` por `organization_id = current_organization_id`) e `gestor_portfolio` (`FOR SELECT`), permitindo criação, leitura e recomposição (D5).
- **Backfill na migration:** `UPDATE charge_items SET quantity = 1 WHERE quantity IS NULL;` e inserir vínculos em `charge_item_contract_items` para `charge_items` existentes com `contract_item_id IS NOT NULL` (ou manter fallback no resolver).

### Mapa de toque

| Camada | Arquivo | Mudança |
|---|---|---|
| Domínio/Agrupamento | `src/app/painel/consumidores/group-assets-by-product.ts` (novo, ≤ 60 linhas) | Função pura `groupAssetsByProduct(assets)` retornando `{ productId, description, totalCount, withSerialCount, withoutSerialCount, entries[] }` (sem usar nome proibido `item`) |
| UI Consumidor | `src/app/painel/consumidores/components/account-card/AccountAssetsList.tsx` + `ProductAssetGroupRow.tsx` (extraído) | Agrupar por `productId` dentro de cada kit ou avulso; linha colapsável expandindo unidades/seriais |
| UI Equipamentos | `src/app/painel/equipamentos/components/IntegratorRequestsCard.tsx`, `IntegratorRequestRow.tsx`, `IntegratorStockCard.tsx`, `IntegratorInTransitCard.tsx` | Agregar linhas por `productId` somando quantidades, mantendo S/N visível no detalhe expandido |
| Boleto — Builder | `src/modules/billing/server/charge-lines-builder.ts` | Agrupar linhas `SERVICO` por `productId`: gerar 1 `ChargeItem` com `quantity = N`, `amount` somado, `description: "{produto} — {N} un."` (quando `N > 1`), `contractItemId: N === 1 ? id : null`, e retornar lista `linkedContractItemIds[]` por linha |
| Boleto — Persistência | `src/modules/billing/server/consumer-charge-emission-service.ts` | Persistir `ChargeItemContractItem` para cada linha de serviço criada |
| Resolver compartilhado | `src/modules/billing/server/charge-contract-items-resolver.ts` (novo, ≤ 80 linhas) | Resolver `contractItemIds` de uma `Charge` consultando `ChargeItemContractItem` + fallback legado para `ChargeItem.contractItemId` |
| Ativação e Estorno | `src/modules/billing/server/service-activation-service.ts`, `src/modules/billing/server/service-revocation-service.ts` | Usar `charge-contract-items-resolver.ts` — garante ativação e estorno exatos mesmo com `ChargeItem.contractItemId === null` |

**Testes:** `group-assets-by-product.test.ts`; `charge-lines-builder.test.ts` (1 un mantém `contractItemId`, N un agrega quantidade e soma `amount`); `service-activation.test.ts` e `service-revocation-service` (estorno bloqueia exatamente os `contractItemId` vinculados via `ChargeItemContractItem`).

---

# FASE B — Fluxos de pedido e lote

## Item 1c — Despacho em lote para distribuidores (sucesso parcial)

**Decisão D2:** permitir despachar vários `EquipmentRequest`s de uma vez com commit individual por pedido e retorno detalhado de sucessos/falhas.

| Camada | Arquivo | Mudança |
|---|---|---|
| Domínio (novo) | `src/modules/equipment/domain/batch-dispatch-rules.ts` (≤ 60 linhas) | `validateBatchDispatchEntries(entries)` + cálculo de duplicidade de seriais entre pedidos selecionados |
| Schema Zod (R-07) | `src/modules/equipment/equipment-dispatch-schemas.ts` (novo, ≤ 60 linhas) | Schema Zod para `itemsJson` (`requestId` UUID, `serialNumbers` string[] não vazio) + `transportInvoiceNumber` (1d) |
| Service (novo) | `src/modules/equipment/server/equipment-suporte-batch-dispatch-service.ts` (≤ 100 linhas) | `fulfillSuporteRequestsBatch(session, rawInput)`: ordena `requestId`s deterministicamente (R-47), executa cada pedido em sua própria `executeTenantTransaction` (`lockEquipmentRequest` + despacho), retornando `{ succeeded: [...], failed: [{ requestId, reason }] }` |
| Action (R-07) | `src/modules/equipment/server/suporte-dispatch-action.ts` | Nova `fulfillSuporteRequestsBatchAction` validando com Zod |
| UI (fatiada) | `DistributorPendingOrdersSection.tsx`, `DistributorOrderDispatchRow.tsx`, `BatchDispatchSelectionBar.tsx` (novo), `useBatchDispatchSelection.ts` (novo) | Checkbox por pedido, exclusão de seriais já marcados em outras linhas (`claimedSerials` corrigido), botão **"Enviar seleção em lote (N pedidos / M un)"** e exibição de resultado parcial |

**Testes:** `batch-dispatch-rules.test.ts`; teste de integração de `fulfillSuporteRequestsBatch` com 2 pedidos (1 sucesso + 1 falha → 1 `ATENDIDO`, outro `PENDENTE`, sem vazamento entre transações).

---

## Item 2a — Gestor > Solicitações de Remessa: agrupar por pedido

**Decisão:** agrupar por `contractItem.equipmentKitId` com fallback por `consumerAccountId + productId` para pedidos sem kit.

| Camada | Arquivo | Mudança |
|---|---|---|
| Query | `src/modules/equipment/server/equipment-request-read.ts` | Adicionar ao `REQUEST_INCLUDE`: `contractItem: { select: { id: true, equipmentKitId: true, equipmentKit: { select: { name: true } } } }` e `fulfillments: { select: { inventory: { select: { serialNumber: true, status: true } } } }` |
| DTO | `src/app/painel/equipamentos/types.ts` | Expor `contractItemId`, `equipmentKitId`, `kitName`, `serialNumbers` e tipo `GroupedRequestDto` |
| Domínio (novo) | `src/modules/equipment/domain/request-grouping-rules.ts` (≤ 60 linhas) | `groupEquipmentRequests(requests)` gerando `{ groupKey, title, totalQuantity, pendingCount, fulfilledCount, serialNumbers, requests }` |
| UI Gestor | `src/app/painel/distribuicao/components/DistributorRequestsCard.tsx`, `DistributorPendingRequestsTable.tsx`, `DistributorMyRequestsCard.tsx`, `RequestHistorySection.tsx` + componente de linha expansível | Linha mestra do grupo com totais agregados + expansão das sublinhas e S/Ns |
| Busca | `src/modules/equipment/domain/request-search-rules.ts` | Permitir filtrar por código/título do grupo ou qualquer `requestCode` interno |

---

# FASE C — Documento fiscal de transporte/remessa

## Item 1d — NF de transporte/remessa (`EquipmentDispatchDocument`)

**Decisão D3:** cabeçalho próprio ligando 1 NF a N movimentos e N pedidos, com RLS completo.

### Schema (novo + alteração)

```prisma
enum EquipmentDispatchType {
  COM_PEDIDO
  AVULSO

  @@map("equipment_dispatch_type")
}

model EquipmentDispatchDocument {
  id             String                @id @default(uuid()) @db.Uuid
  documentNumber String                @map("document_number") @db.VarChar(100)
  issuerOrgId    String                @map("issuer_org_id") @db.Uuid
  recipientOrgId String                @map("recipient_org_id") @db.Uuid
  dispatchType   EquipmentDispatchType @map("dispatch_type")
  issuedAt       DateTime              @default(now()) @map("issued_at") @db.Timestamptz(3)
  notes          String?               @map("notes") @db.Text
  createdAt      DateTime              @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt      DateTime              @updatedAt @map("updated_at") @db.Timestamptz(3)
  createdBy      String?               @map("created_by") @db.Uuid
  updatedBy      String?               @map("updated_by") @db.Uuid

  movements EquipmentMovement[]

  @@index([documentNumber])
  @@index([issuerOrgId])
  @@index([recipientOrgId])
  @@map("equipment_dispatch_documents")
}

// Em EquipmentMovement:
dispatchDocumentId String? @map("dispatch_document_id") @db.Uuid
dispatchDocument   EquipmentDispatchDocument? @relation(fields: [dispatchDocumentId], references: [id], onDelete: SetNull)
@@index([dispatchDocumentId])
```

- **RLS (R-24) na migration:** `ENABLE` + `FORCE ROW LEVEL SECURITY` em `equipment_dispatch_documents`, replicando o padrão de `equipment_movements`:
  - `support_all`: `current_scope = 'SUPORTE'`
  - `system_all`: `current_scope = 'SYSTEM'`
  - `tenant_select`: `issuer_org_id = current_organization_id OR recipient_org_id = current_organization_id`
  - `tenant_insert`: `issuer_org_id = current_organization_id`

### Mapa de toque

| Camada | Arquivo | Mudança |
|---|---|---|
| Domínio (novo) | `src/modules/equipment/domain/dispatch-document-rules.ts` (≤ 60 linhas) | Validação pura do número da NF de transporte (obrigatória no despacho, mín. 3 chars) |
| Service (novo) | `src/modules/equipment/server/dispatch-document-service.ts` (≤ 80 linhas) | `createDispatchDocument(tx, ...)` criando o cabeçalho e retornando `id` |
| Ledger | `src/modules/equipment/server/equipment-movement-ledger.ts` | `MovementEntry` aceita `dispatchDocumentId?: string | null` |
| Pós-despacho (novo) | `src/modules/equipment/server/equipment-dispatch-post-hook.ts` (≤ 100 linhas) | Orquestra criação/vinculação de `EquipmentDispatchDocument` (e na Fase D aciona comodato) |
| Despachos | `equipment-suporte-dispatch-service.ts`, `equipment-suporte-batch-dispatch-service.ts`, `equipment-batch-dispatch-service.ts`, `equipment-custody-service.ts`, `equipment-kit-assembly-service.ts` | Receber `transportInvoiceNumber` (obrigatório na expedição; RMA/devolução não exige), criar 1 `EquipmentDispatchDocument` por remessa (no lote 1c, 1 NF cobre o lote por destinatário) |
| UI | `TransportInvoiceField.tsx` (novo), `ManualDistributorDispatchForm.tsx`, `BatchDispatchSelectionBar.tsx`, `FulfillRequestModal.tsx`, `FulfillSuporteRequestModal.tsx`, `InTransitSection.tsx`, `IntegratorInTransitCard.tsx`, `ConfirmBatchReceiptModal.tsx` | Campo "NF de Transporte/Remessa" nos envios e exibição do número da NF em trânsito/recebimento |

---

# FASE D — Billing & Faturamento B2B (Maior Risco)

> **Pré-requisito (R-15):** executar `rtk test` completo antes de iniciar a Fase D e garantir 100% verde.

## Item 3b — Toggle exige/gera 1º boleto na mesma transação (`ATIVO` só após pagamento)

**Decisões D5 e D11:**
- Ao clicar no toggle **"Solicitar Ativação"** (`LIGADO`), o servidor valida e emite/atualiza o boleto de ativação **dentro da mesma `tx`** de `setAssetStatus`.
- O ativo permanece em `AGUARDANDO_PAGAMENTO` até a quitação confirmada pelo Suporte (`ATIVO`).
- **Hardware pai antes de serviços:** se ao ligar um hardware pai ainda não houver serviços ligados (`groups.length === 0` após exclusão de `isHardware` — D10), `setAssetStatus` conclui normalmente retornando `activationChargeId: null` sem erro.
- **2º+ ativo na mesma conta:**
  - Se existir `Charge` de ativação (`source = 'SOLICITACAO_ATIVACAO'` ou `split = 'SERVICO'`) aberta com `boletoSentAt === null`: **recompõe** essa cobrança (atualiza `totalAmount`, substitui `ChargeItem`s e `ChargeItemContractItem`s com todos os serviços `LIGADO`s elegíveis da conta).
  - Se o boleto anterior já foi enviado (`boletoSentAt !== null`): gera **cobrança complementar** contendo apenas os novos serviços ainda não vinculados a nenhuma cobrança ativa/paga (com `split: 'SERVICO'`).
- **Taxa Asaas (correção obrigatória):** em `src/modules/billing/server/consumer-charge-emission-service.ts:51`, alterar `const fee = split === 'SERVICO' ? 0 : getOperationalFee(channel);` para `const fee = getOperationalFee(channel);` — pois a ativação agora emite somente `split: 'SERVICO'` e não deve zerar a taxa operacional do canal Asaas.

| Camada | Arquivo | Mudança |
|---|---|---|
| Domínio (novo) | `src/modules/billing/domain/activation-toggle-rules.ts` (≤ 60 linhas) | Regras puras para elegibilidade de toggle + regra de recomposição vs complementar |
| Domínio (fatiado) | `src/modules/contracts/domain/bulk-enable-charge-rules.ts` (≤ 60 linhas) | Regras de cobrança para ativação em lote (extraído de `bulk-enable-rules.ts`) |
| Service (novo) | `src/modules/billing/server/activation-charge-tx-service.ts` (≤ 100 linhas) | `ensureActivationChargeInTx(tx, session, consumerAccountId, now)`: gera/recompõe/complementa cobrança na **mesma `tx`**, sem `executeTenantTransaction` aninhada; retorna `chargeId | null` |
| Refatoração | `src/modules/billing/server/first-boleto-generation-service.ts` | Delegar para `activation-charge-tx-service.ts` quando usado manualmente como fallback |
| Service | `src/modules/contracts/server/contract-item-status-service.ts` | No branch `LIGADO`, chamar `ensureActivationChargeInTx` e retornar `activationChargeId` real (remove `null` hardcoded da linha 90) |
| Bulk | `src/modules/contracts/server/contract-item-bulk-enable-service.ts`, `bulk-enable-persistence.ts` | Mesma chamada a `ensureActivationChargeInTx` no lote |
| Actions | `src/app/painel/consumidores/contract-item-link-actions.ts`, `contract-item-bulk-actions.ts` | Conectar branch morto de `activationChargeId` e corrigir mensagem de lote ("Ativação solicitada e boleto gerado/atualizado") |
| UI | `src/app/painel/consumidores/components/account-card/asset-action-state.ts`, `first-boleto-button.tsx` | Exibir badge/status do boleto vinculado e manter geração manual apenas como fallback |
| Regras | `src/modules/billing/domain/activation-charge-rules.ts` | Garantir que cobranças `split === 'SERVICO'` (incluindo complementares com `priorPaidChargesCount > 0`) sejam aceitas no workflow de envio/pagamento/confirmação |
| Consumo | `src/modules/billing/domain/activation-status-rules.ts` (`assertServiceIsActive`) | Aplicar nos pontos de leitura/uso de serviço ativo ou registrar escopo se ainda não houver rota de consumo |

---

## Item 2b — Boleto de comodato (Asaas B2B Suporte ← Integrador) + Separação Hardware vs Serviços

**Decisões D6, D7, D8, D9, D10 e Melhorias M1–M5:**

### 1. Schema Prisma (alteração + novas tabelas)

```prisma
// Em Product (prisma/schema.prisma):
equipmentPrice Decimal? @map("equipment_price") @db.Decimal(12, 2)
// Obs.: Product.comodatoMonths já existente é reutilizado como nº de parcelas.

model ComodatoCharge {
  id                 String                 @id @default(uuid()) @db.Uuid
  organizationId     String                 @map("organization_id") @db.Uuid // Integrador pagador (sempre isDistributor=false)
  managerId          String?                @map("manager_id") @db.Uuid      // Gestor distribuidor (quando houver)
  equipmentRequestId String?                @map("equipment_request_id") @db.Uuid
  dispatchDocumentId String?                @map("dispatch_document_id") @db.Uuid
  productId          String                 @map("product_id") @db.Uuid
  quantity           Int                    @map("quantity")
  totalAmount        Decimal                @map("total_amount") @db.Decimal(12, 2)
  installmentsCount  Int                    @map("installments_count")
  channel            ChargeChannel          @default(ASAAS) @map("channel")
  status             ChargeStatus           @default(EMITIDA) @map("status")
  confirmedBy        ActivationConfirmedBy? @map("confirmed_by")
  confirmationReason String?                @map("confirmation_reason") @db.VarChar(500)
  createdAt          DateTime               @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt          DateTime               @updatedAt @map("updated_at") @db.Timestamptz(3)
  createdBy          String?                @map("created_by") @db.Uuid
  updatedBy          String?                @map("updated_by") @db.Uuid
  deletedAt          DateTime?              @map("deleted_at") @db.Timestamptz(3)

  installments ComodatoInstallment[]

  @@index([organizationId, status])
  @@index([managerId])
  @@index([dispatchDocumentId])
  @@map("comodato_charges")
}

model ComodatoInstallment {
  id                       String       @id @default(uuid()) @db.Uuid
  comodatoChargeId         String       @map("comodato_charge_id") @db.Uuid
  organizationId           String       @map("organization_id") @db.Uuid
  managerId                String?      @map("manager_id") @db.Uuid
  installmentNumber        Int          @map("installment_number")
  totalInstallments        Int          @map("total_installments")
  dueDate                  DateTime     @map("due_date") @db.Timestamptz(3)
  amount                   Decimal      @map("amount") @db.Decimal(12, 2)
  status                   ChargeStatus @default(EMITIDA) @map("status")
  asaasChargeId            String?      @unique @map("asaas_charge_id") @db.VarChar(80)
  boletoSentAt             DateTime?    @map("boleto_sent_at") @db.Timestamptz(3)
  boletoReference          String?      @map("boleto_reference") @db.VarChar(120)
  integratorReportedPaidAt DateTime?    @map("integrator_reported_paid_at") @db.Timestamptz(3)
  paidAt                   DateTime?    @map("paid_at") @db.Timestamptz(3)
  createdAt                DateTime     @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt                DateTime     @updatedAt @map("updated_at") @db.Timestamptz(3)

  comodatoCharge ComodatoCharge @relation(fields: [comodatoChargeId], references: [id], onDelete: Restrict)

  @@unique([comodatoChargeId, installmentNumber])
  @@index([organizationId, status])
  @@map("comodato_installments")
}
```

- **Unique parcial na migration SQL (R-47):**
  ```sql
  CREATE UNIQUE INDEX comodato_charges_active_request_uidx
  ON comodato_charges (equipment_request_id)
  WHERE equipment_request_id IS NOT NULL AND status <> 'CANCELADA' AND deleted_at IS NULL;
  ```
- **RLS (R-24) na migration:** `ENABLE` + `FORCE ROW LEVEL SECURITY` em `comodato_charges` e `comodato_installments`:
  - `support_all`: `current_scope = 'SUPORTE'`
  - `system_all`: `current_scope = 'SYSTEM'`
  - `tenant_select`: `organization_id = current_organization_id OR (current_scope = 'GESTOR' AND manager_id = current_organization_id)`
  - `tenant_update`: `organization_id = current_organization_id` (para `integratorReportedPaidAt`)
  - **`gestor_insert`**: `FOR INSERT` quando `current_scope = 'GESTOR' AND manager_id = current_organization_id` (obrigatório para o Gestor emitir ao despachar estoque livre ao Integrador).

### 2. Regras de Emissão, Idempotência e Webhooks

| Camada | Arquivo | Mudança |
|---|---|---|
| Domínio (novo) | `src/modules/billing/domain/comodato-charge-rules.ts` (≤ 60 linhas) | Valida produto (`isHardware`), `equipmentPrice > 0`, `comodatoMonths >= 1`, **trava M5** (`payerOrg.isDistributor === false`), cálculo de parcelas com ajuste de centavos na 1ª/última parcela |
| Domínio (novo) | `src/modules/billing/domain/comodato-workflow-rules.ts` (≤ 60 linhas) | Etapas por parcela (`EMITIDA → BOLETO_ENVIADO → PAGO_INFORMADO → PAGA`) e status agregado do cabeçalho `ComodatoCharge` |
| Service (novo) | `src/modules/billing/server/comodato-charge-service.ts` (≤ 100 linhas) | `emitComodatoChargeInTx(tx, ...)` transacional: checa idempotência por `equipmentRequestId` (e evita duplicar se o Suporte já emitiu no pedido escalonado), gera `ComodatoCharge` + N `ComodatoInstallment` com `asaasChargeId: 'asaas_sim_' + randomUUID()` e `recordAudit` |
| Despacho Suporte | `equipment-suporte-dispatch-service.ts` + `equipment-dispatch-post-hook.ts` | Se `toDistributor === false` → emite contra `requesterOrgId`; se `toDistributor === true` e `originRequestId !== null` → carrega `originRequest.requesterOrgId` e emite contra esse Integrador; se `originRequestId === null` (estoque livre) → não emite |
| Despacho Gestor | `equipment-custody-service.ts` (`dispatchHardwareFromGestor`) e `equipment-kit-assembly-service.ts` (`assembleAndDispatchKit`) | Verifica `integrator.managerId === session.organizationId` e se o `pendingRequest` (ou serial) ainda não possui `ComodatoCharge` ativa; se não existir, emite contra `integratorOrgId` |
| Webhooks Asaas | `src/modules/billing/server/asaas-payment-application-service.ts`, `src/modules/billing/server/asaas-refund-application-service.ts` | Além de `tx.charge` e `tx.closingReport`, buscar `tx.comodatoInstallment` por `asaasChargeId`; quitar/estornar a parcela, recalcular status de `ComodatoCharge` (`PAGA` quando todas quitadas, `ESTORNADA`/`EMITIDA` no estorno) e chamar `recordAudit` com `actorId: null` |
| Separação Hardware | `src/modules/billing/server/first-boleto-partition.ts` (modos `UNICO` e `split`), `src/modules/billing/domain/eligible-license-items.ts` (`filterEligibleLicenseItems`) | Excluir `isHardware: true` da lista faturável de licenças (tanto ativação quanto ciclos mensais e `ClosingReport`), mantendo `isHardware` apenas em `isKitSharedServiceEligible` e preservando serviços embarcados de `isThirdPartyHardware: true` |
| Catálogo (M3) | `src/modules/catalog/product-commercial-schema.ts` (novo), `product-full-update-service.ts`, `ProductEquipmentPriceField.tsx` (novo), `product-edit-commercial-fields.tsx` | Campo `equipmentPrice` obrigatório (> 0) e `comodatoMonths >= 1` quando `isHardware === true` |
| UI Integrador (M1) | `/painel/financeiro` (`actions.ts` / componentes) | Separar aba **"A Pagar à Khroma (Suporte)"** (`ComodatoCharge`/`ComodatoInstallment` + `ClosingReport` + 1º boleto de ativação) vs aba **"Cobranças aos Meus Clientes"** (`Charge` B2C) |
| UI Gestor (M4) | `InTransitSection.tsx`, `DistributorRequestsCard.tsx` | Selo de transparência logística: *"Boleto de comodato emitido ao Integrador"* vs *"Boleto será emitido ao despachar ao Integrador"* |
| UI Suporte | `/painel/faturamento` + `send-activation-boleto-modal.tsx` / `boleto-send-shared-service.ts` | Envio/confirmação de parcelas de `ComodatoCharge` |
| Permissões | `src/server/role-permissions.ts` | `comodato:emit`, `comodato:send-boleto`, `comodato:confirm` |

---

## 4. Resumo de Esforço & Histórico de Auditoria

### Esforço Estimado
| Fase | Itens | Esforço estimado |
|---|---|---|
| Fase A | 1b, 1a, 3a (UI + `ChargeItemContractItem` + resolver) | ~2–2,5 dias |
| Fase B | 1c (lote parcial + Zod + locks), 2a (agrupamento Gestor) | ~4–5 dias |
| Fase C | 1d (`EquipmentDispatchDocument` + RLS + UI) | ~3 dias |
| Fase D | 3b (toggle na mesma `tx` + recomposição/complementar + FEE), 2b (`ComodatoCharge`/`Installment` + webhooks + separação hardware + M1–M5) | ~7–9 dias |
| **Total** | | **~16–19,5 dias** |

### Registro da Auditoria Elephant-Goldfish
- **Rodada 1 (Goldfish → REVISE):** identificou ausência de `Product.equipmentPrice`, `Charge.consumerAccountId` NOT NULL, Asaas simulado, transação aninhada em `setAssetStatus`, quebra de estorno por `contractItemId: null`, ausência de RLS em `EquipmentDispatchDocument`, vazamento de hardware no modo `UNICO`, omissão de Zod/R-47 e 11 arquivos no limite R-03.
- **Rodada 2 (Goldfish → REVISE):** validou correções de R1 e capturou 4 bloqueios residuais — lookup de `ComodatoCharge` no webhook Asaas, policy `INSERT` do Gestor + `assembleAndDispatchKit` + idempotência, 3 conflitos de `setAssetStatus`/`isActivationCharge`/`FEE`, e exclusão de `isHardware` em `filterEligibleLicenseItems` — além de 6 arquivos extras próximos ao teto R-03.
- **Versão atual (v2 consolidada):** incorpora integralmente todos os achados R1 + R2 e decisões D1–D11 / M1–M5. **Pronta para execução por fases** após autorização para iniciar a Fase A.
