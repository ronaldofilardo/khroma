# Módulo `contracts` (Peanut)

Contas de consumidor final, itens contratados, kits de equipamentos, licenças CRM e vínculos de ativação/RMA.

## Entrypoints principais (`src/modules/contracts/server/`)

- **Contas de consumidor:** `consumer-account-create-service.ts`, `consumer-account-update-service.ts`, `consumer-account-lead-convert.ts`, `consumer-crm-service.ts`, `consumer-crm-license-service.ts`
- **Itens contratados:** `contract-item-create-service.ts`, `contract-item-update-service.ts`, `contract-item-status-service.ts`, `contract-item-delete-service.ts`, `contract-item-bulk-enable-service.ts`, `contract-item-add-services-service.ts`
- **Kits e hardware:** `equipment-kit-service.ts`, `equipment-kit-append-service.ts`, `equipment-kit-rename-service.ts`, `assign-hardware-serial-service.ts`, `equipment-replacement-service.ts`
- **Leituras de painel:** `integrator-panel-read-service.ts`, `integrator-account-detail-read-service.ts`, `installed-bundle-read.ts`, `painel-overview-summary-read.ts`
- **Vínculo de comprovantes:** `receipt-link-read.ts`, `receipt-link-apply-service.ts`, `receipt-link-actions.ts`

## Invariantes e cuidados

- Todo acesso exige `executeTenantTransaction` com escopo de integrador (`integrator-scope-guard.ts`) e permissão atômica.
- **Terminologia:** `EquipmentKit` / `isKit` no código; no banco as colunas/tabelas legadas são `equipment_combos` / `is_combo` (`@@map`).
- **Preços e hardware:** ativação de serviço vinculado a hardware passa por `contract-item-hardware-activation-guard.ts` e `contract-service-price-guard.ts`.
- **RMA / troca de serial:** sincroniza serviços e estoque via `contract-inventory-sync.ts`, `contract-item-serial-swap.ts` e `equipment-rma-service-sync.ts`.

## Efeitos colaterais

- Atualiza saldo/status de inventário em conjunto com o módulo `equipment`.
- Altera fatos geradores que alimentam a cobrança no módulo `billing`.
- Grava auditoria (`recordAudit`) em mudanças de status, exclusões lógicas e substituições de equipamento.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md) · [`docs/glossario.md`](../../../docs/glossario.md)
