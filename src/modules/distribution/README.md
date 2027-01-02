# Módulo `distribution` (Peanut)

Apuração e distribuição de repasses por produto a partir de licenças quitadas (rascunhos, lotes, linhas, faturas e pagamentos).

## Entrypoints principais (`src/modules/distribution/server/`)

- **Geração e rascunho:** `distribution-generation-service.ts`, `distribution-draft-service.ts`, `distribution-seed-collection-service.ts`, `distribution-catalog-loader.ts`, `distribution-rule-builder.ts`, `distribution-prorata-units.ts`
- **Coleta de seeds:** `distribution-activation-seeds.ts`, `distribution-comodato-seeds.ts`, `distribution-complement-seeds.ts`, `distribution-seed-accumulator.ts`
- **Persistência e transições:** `distribution-run-persistence-service.ts`, `distribution-run-transition-service.ts`
- **Faturamento / repasses:** `distribution-supplier-invoice-service.ts`, `distribution-supplier-payment-service.ts`, `gestor-distribution-invoice-service.ts`, `distribution-invoice-upsert.ts`
- **Leitura e guarda de escopo:** `distribution-panel-read-service.ts`, `distribution-scope-guard.ts`

## Invariantes e cuidados

- Base de apuração = licenças efetivamente quitadas; nunca apure sobre cobrança em aberto.
- Cálculos de pró-rata e distribuição evitam `float` e respeitam `Decimal(12,2)`.
- Acesso às visões de painel passa por `distribution-scope-guard.ts` e RLS.
- A aba padrão de `/painel/distribuicao` (Suporte e Gestor) é `'consolidated'`.

## Efeitos colaterais

- Transições de lote e baixa de linhas atualizam estado financeiro e registram auditoria.
- Depende das regras de participação definidas em `catalog` e dos recebimentos confirmados em `billing`.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md) · [`docs/TRD.md`](../../../docs/TRD.md)
