# Módulo `equipment` — Contrato Rápido (Peanut)

Responsável pelo ciclo físico e operacional de hardware: lotes de entrada, rastreio unificado por série (`S/N`), remessas, solicitações/kits, reservas, recebimento no Distribuidor/Integrador, demanda consolidada & pedidos ao fornecedor (F40), geocodificação por CEP e **Visão Consolidada** (`consolidated`).

## 1. Fronteiras & Subdomínios

- **`domain/`** — Regras puras (sem I/O, sem `@prisma/client`): estágios de rastreio (`stock-tracking-stage-types.ts`, `stock-lifecycle-rules.ts`), consolidação de demanda (`demand-consolidation-rules.ts`, `demand-allocation-rules.ts`), exportação CSV anti-fórmula (`purchase-order-export-rules.ts`), agrupamento de mapa/localização (`equipment-map-grouping.ts`) e regras de scanner/kit/RMA.
- **`server/`** — Serviços transacionais, actions e repositórios:
  - *Rastreio por Série:* `stock-tracking-read.ts`, `stock-tracking-list-repository.ts`, `stock-tracking-hydrate-repository.ts`, `equipment-map-repository.ts`.
  - *Visão Consolidada (`consolidated`):* `consolidated-overview-action.ts`, `consolidated-overview-repository.ts`, `consolidated-services-repository.ts`, `distributor-consolidated-action.ts`, `distributor-consolidated-repository.ts`, `integrator-consolidated-action.ts`, `integrator-consolidated-repository.ts`.
  - *F40 Demanda & Compras:* `distribution-tab-read.ts`, `purchase-order` / `demand-allocation` (exclusivo `SUPORTE`, permissão `equipment:purchase-order:manage`).
  - *Geocodificação:* `cep-geocode-service.ts`, `cep-geocode-repository.ts` (cache global `cep_coordinates`, exceção R-24 sem RLS).
  - *Erros & Consistência:* subclasses semânticas de `AppError` (evitar `Error` genérico).

## 2. Invariantes Críticas

- **Rastreabilidade de S/N:** seriais (`EquipmentInventory`) são imutáveis e auditáveis — nunca deletados fisicamente (`BAIXADO`/devolução reversa).
- **Sigilo ao fornecedor & PII:** exportação CSV de `PurchaseOrder` lê apenas `PurchaseOrder`, `PurchaseOrderLine` e `Product(code, name)`, com neutralização anti-fórmula (R-46). O papel `ESTOQUISTA` nunca recebe PII de cliente final no scanner.
- **Kits & RMA:** cancelamento/recusa de kit escalado só reabre `originRequestId` sem irmãos pendentes/em trânsito; substituição de equipamento migra serviços compatíveis preservando histórico.
- **Performance:** paginação server-side e pushdown CTE em `stock-tracking-*`; carregamento lazy por aba em `/painel/distribuicao` e `/painel/equipamentos`.

## 3. Efeitos Colaterais & Referências

- **Banco:** `equipment_inventories`, `equipment_batches`, `equipment_requests`, `equipment_request_fulfillments`, `purchase_orders`, `purchase_order_lines`, `demand_allocations`, `cep_coordinates`.
- **Integrações:** BrasilAPI (`https://brasilapi.com.br/api/cep/v2/{cep}`) via `CepGeocodeProvider` desacoplado (somente 8 dígitos do CEP).
- **Referências:** [`docs/ste-dev.md`](../../../docs/ste-dev.md) §12 e §13 · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md) · [`docs/FLUXO_USUARIO.md`](../../../docs/FLUXO_USUARIO.md).
