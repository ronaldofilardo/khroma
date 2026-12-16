'use client';

import { useState } from 'react';
import { ProductFullModal } from '@/app/painel/configuracoes/components/product-modal';
import type {
  ComodatoVersionDto,
  CompanyDto,
  LinkDto,
  ParticipationDto,
  PriceDto,
  ProductDto,
} from '@/app/painel/configuracoes/dto';
import { ProductsSectionHeader } from './products-section-header';
import { ProductsTable } from './products-table';
import { ProductFilterBar } from './product-filter-bar';
import { filterProducts, type ProductFilterCriteria } from './product-filter';
import { ProductConfirmActionModal } from './product-confirm-action-modal';
import { ComodatoPriceVersionModal } from './comodato-price-version-modal';
import { useProductLifecycleModal } from './use-product-lifecycle-modal';

export function ProductsSection({
  products,
  companies,
  links,
  prices,
  participations,
  currentComodatoVersion,
}: {
  readonly products: readonly ProductDto[];
  readonly companies: readonly CompanyDto[];
  readonly links: readonly LinkDto[];
  readonly prices: readonly PriceDto[];
  readonly participations: readonly ParticipationDto[];
  readonly currentComodatoVersion?: ComodatoVersionDto | null;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isComodatoModalOpen, setIsComodatoModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | undefined>(undefined);
  const [filters, setFilters] = useState<ProductFilterCriteria>({ codeQuery: '', nameQuery: '' });
  const lifecycle = useProductLifecycleModal();

  const filteredProducts = filterProducts(products, filters);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <ProductsSectionHeader
        currentComodatoVersion={currentComodatoVersion}
        onOpenComodatoModal={() => setIsComodatoModalOpen(true)}
        onOpenCreateProduct={() => {
          setEditingProduct(undefined);
          setIsModalOpen(true);
        }}
      />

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

      {isComodatoModalOpen && (
        <ComodatoPriceVersionModal
          isOpen={isComodatoModalOpen}
          onClose={() => setIsComodatoModalOpen(false)}
          products={products}
          participations={participations}
          currentVersion={currentComodatoVersion}
        />
      )}

      <ProductConfirmActionModal
        product={lifecycle.pendingAction?.product ?? null}
        mode={lifecycle.pendingAction?.mode ?? null}
        onClose={lifecycle.closeLifecycleModal}
      />
    </div>
  );
}
