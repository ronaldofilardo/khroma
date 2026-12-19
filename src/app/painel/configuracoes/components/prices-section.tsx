'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import type { ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { PriceCreateModalForm } from './price-create-modal-form';
import { ParticipationCreateModalForm } from './participation-create-form';
import { PricesTable } from './prices-table';

export function PricesSection({
  prices,
  products,
  participations,
}: {
  readonly prices: readonly PriceDto[];
  readonly products: readonly ProductDto[];
  readonly participations: readonly ParticipationDto[];
}) {
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | undefined>(undefined);

  function handleOpenPartModal(productId?: string) {
    setSelectedProductId(productId);
    setIsPartModalOpen(true);
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Tabela de Preços & Repasses Fixos de Licença
          </Heading>
          <Text tone="secondary">
            Configure o valor mensal de cada licença e os repasses fixos em R$ distribuídos aos atores (Fornecedor, fornecedor, admin).
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setIsPriceModalOpen(true)}>
            + Novo Preço de Licença
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleOpenPartModal(undefined)}>
            + Novo Repasse Fixo
          </Button>
        </div>
      </div>

      <PricesTable
        products={products}
        prices={prices}
        participations={participations}
        onAddRule={handleOpenPartModal}
      />

      <Modal
        isOpen={isPriceModalOpen}
        onClose={() => setIsPriceModalOpen(false)}
        title="Novo Preço de Licença (Custo Mensal)"
        description="Defina o valor base cobrado mensalmente por licença ativa."
      >
        <PriceCreateModalForm products={products} onSuccess={() => setIsPriceModalOpen(false)} />
      </Modal>

      <Modal
        isOpen={isPartModalOpen}
        onClose={() => setIsPartModalOpen(false)}
        title="Novo Repasse Fixo por Licença (R$)"
        description="Cadastre a parcela fixa em R$ repassada a um ator participante desta licença."
      >
        <ParticipationCreateModalForm
          products={products}
          defaultProductId={selectedProductId}
          onSuccess={() => setIsPartModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
