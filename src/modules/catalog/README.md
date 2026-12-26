# Módulo `catalog` (Peanut)

Catálogo comercial de produtos/serviços, planos, preços de licença, empresas/fornecedores, participações e políticas de inadimplência.

## Entrypoints principais (`src/modules/catalog/server/`)

- **Leitura:** `catalog-read.ts`
- **Produtos e serviços:** `product-service.ts`, `product-full-create-service.ts`, `product-full-update-service.ts`, `product-lifecycle-service.ts`, `product-hardware-service-sync.ts`
- **Empresas e vínculos:** `company-create-service.ts`, `company-update-service.ts`, `company-link-service.ts`, `company-link-replacement-service.ts`, `company-product-attach-service.ts`, `company-actor-repass-service.ts`
- **Participações e preços:** `participation-create-service.ts`, `participation-update-service.ts`, `participation-approval-service.ts`, `license-price-service.ts`, `product-link-create-service.ts`, `product-link-end-service.ts`
- **Comodato e inadimplência:** `comodato-version-publish-service.ts`, `comodato-license-sync.ts`, `delinquency-policy-service.ts`

## Invariantes e cuidados

- **Terminologia:** `FORNECEDOR` substitui `SPE` na UI, código e Prisma Client, preservando `@map("SPE")` no enum `participation_actor` do PostgreSQL.
- **Valores financeiros:** preços e repasses usam `Decimal(12,2)` — nunca `float`.
- **Aprovação:** alterações de participação passam por `participation-input-validation.ts` e `participation-approval-service.ts`.
- O monolito histórico `catalog-service.ts` foi removido; importe sempre do sub-domínio específico acima.

## Efeitos colaterais

- Publicação de versão de comodato (`comodato-version-publish-service.ts`) sincroniza licenças vinculadas.
- Vínculos de produto e regras de participação impactam diretamente o cálculo de repasses em `distribution`.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md) · [`docs/glossario.md`](../../../docs/glossario.md)
