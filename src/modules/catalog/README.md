# Módulo `catalog` (Peanut)

Catálogo comercial de produtos/serviços, planos, preços de licença, empresas/fornecedores, participações e políticas de inadimplência.

## Entrypoints principais (`src/modules/catalog/server/`)

- **Leitura:** `catalog-read.ts`
- **Produtos e serviços:** `product-full-create-service.ts`, `product-full-update-service.ts`, `product-lifecycle-service.ts`, `product-hardware-service-sync.ts`
- **Empresas e vínculos:** `company-create-service.ts`, `company-update-service.ts`, `company-link-service.ts`, `company-link-replacement-service.ts`, `company-product-attach-service.ts`, `company-actor-repass-service.ts`
- **Participações:** `product-participation-sync-service.ts`
- **Comodato e inadimplência:** `comodato-version-publish-service.ts`, `comodato-license-sync.ts`, `delinquency-policy-service.ts`

## Invariantes e cuidados

- **Terminologia:** `FORNECEDOR` substitui `SPE` na UI, código e Prisma Client, preservando `@map("SPE")` no enum `participation_actor` do PostgreSQL.
- **Valores financeiros:** preços e repasses usam `Decimal(12,2)` — nunca `float`.
- O monolito histórico `catalog-service.ts` foi removido; importe sempre do sub-domínio específico acima.

## Efeitos colaterais

- Publicação de versão de comodato (`comodato-version-publish-service.ts`) sincroniza licenças vinculadas.
- Vínculos de produto e regras de participação impactam diretamente o cálculo de repasses em `distribution`.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md) · [`docs/glossario.md`](../../../docs/glossario.md)
