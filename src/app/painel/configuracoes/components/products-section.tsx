'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { ProductFullModal } from '@/app/painel/configuracoes/components/product-modal';
import type {
  CompanyDto,
  LinkDto,
  ParticipationDto,
  PriceDto,
  ProductDto,
} from '@/app/painel/configuracoes/dto';
import { ProductsTable } from './products-table';
import { ProductFilterBar } from './product-filter-bar';
import { filterProducts, type ProductFilterCriteria } from './product-filter';
import { ProductConfirmActionModal } from './product-confirm-action-modal';
import { useProductLifecycleModal } from './use-product-lifecycle-modal';

export function ProductsSection({
  products,
  companies,
  links,
  prices,
  participations,
}: {
  readonly products: readonly ProductDto[];
  readonly companies: readonly CompanyDto[];
  readonly links: readonly LinkDto[];
  readonly prices: readonly PriceDto[];
  readonly participations: readonly ParticipationDto[];
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | undefined>(undefined);
  const [filters, setFilters] = useState<ProductFilterCriteria>({ codeQuery: '', nameQuery: '' });
  const lifecycle = useProductLifecycleModal();

  const filteredProducts = filterProducts(products, filters);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Catálogo Unificado de Produtos, Equipamentos & Serviços
          </Heading>
          <Text tone="secondary">
            Gestão centralizada de hardware, comodato, preços de licença, fornecedores SPE e divisão de repasses fixos em R$.
          </Text>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingProduct(undefined);
            setIsModalOpen(true);
          }}
        >
          + Novo Produto / Serviço
        </Button>
      </div>

      <ProductFilterBar
        filters={filters}
        onChange={setFilters}
        totalCount={products.length}
        filteredCount={filteredProducts.length}
      />

      <ProductsTable
        products={filteredProducts}
        prices={prices}
        links={links}
        participations={participations}
        onEdit={(product) => {
          setEditingProduct(product);
          setIsModalOpen(true);
        }}
        onToggleActive={lifecycle.openToggleActive}
        onDelete={lifecycle.openDelete}
      />

      <ProductFullModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={editingProduct}
        products={products}
        prices={prices}
        links={links}
        participations={participations}
        companies={companies}
      />

      <ProductConfirmActionModal
        product={lifecycle.pendingAction?.product ?? null}
        mode={lifecycle.pendingAction?.mode ?? null}
        onClose={lifecycle.closeLifecycleModal}
      />
    </div>
  );
}
