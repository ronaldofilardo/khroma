'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import type { CompanyDto, LinkDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { LinkCreateForm } from './link-create-form';
import { ProductLinksCard } from './product-links-card';

export function LinksSection({
  links,
  products,
  companies,
}: {
  readonly links: readonly LinkDto[];
  readonly products: readonly ProductDto[];
  readonly companies: readonly CompanyDto[];
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | undefined>(undefined);

  function handleOpenModal(productId?: string) {
    setSelectedProductId(productId);
    setIsModalOpen(true);
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Vínculos Produto × Empresas (Fornecedor)
          </Heading>
          <Text tone="secondary">
            Um produto pode ser operado por mais de umo Fornecedor simultaneamente, permitindo múltiplos
            fornecedores ou consórcios por licença.
          </Text>
        </div>
        <Button size="sm" onClick={() => handleOpenModal()}>
          + Vincular Produto ao Fornecedor
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        {products.length === 0 ? (
          <Text tone="muted">Nenhum produto cadastrado no catálogo ainda.</Text>
        ) : (
          products.map((product) => (
            <ProductLinksCard
              key={product.id}
              product={product}
              productLinks={links.filter((link) => link.productId === product.id)}
              onAddLink={handleOpenModal}
            />
          ))
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Vincular Produto à Empresa (Fornecedor)"
        description="Associe uma ou mais empresas responsáveis legais pelo fornecimento do produto."
      >
        <LinkCreateForm
          products={products}
          companies={companies}
          defaultProductId={selectedProductId}
          onSuccess={() => setIsModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
