'use client';

import { Modal } from '@/design-system/primitives/modal';
import type {
  CompanyDto,
  LinkDto,
  ParticipationDto,
  PriceDto,
  ProductDto,
} from '@/app/painel/configuracoes/dto';
import { ProductCreateModalForm } from './product-create-modal-form';
import { ProductEditFullForm } from './product-edit-full-form';

export { ProductCreateModalForm };

export function ProductFullModal({
  isOpen,
  onClose,
  product,
  products = [],
  prices,
  links,
  participations,
  companies,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly product?: ProductDto;
  readonly products?: readonly ProductDto[];
  readonly prices: readonly PriceDto[];
  readonly links: readonly LinkDto[];
  readonly participations: readonly ParticipationDto[];
  readonly companies: readonly CompanyDto[];
}) {
  const isEditing = product !== undefined;
  const currentPrice = product
    ? prices.find((price) => price.productId === product.id && price.vigent)
    : undefined;
  const currentLink = product
    ? links.find((link) => link.productId === product.id && link.vigent)
    : undefined;
  const productParticipations = product
    ? participations.filter((rule) => rule.productId === product.id)
    : [];

  const availableServices = products.filter((service) => !service.isHardware);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="5xl"
      title={isEditing ? `Editar Produto: ${product.code} — ${product.name}` : 'Novo Produto ou Serviço'}
      description={
        isEditing
          ? 'Painel unificado: configure dados cadastrais, comodato, preço de licença, concessionário Fornecedor e divisão de repasses fixos.'
          : 'Cadastre o produto ou serviço completo com seus parâmetros operacionais e comerciais.'
      }
    >
      {isEditing ? (
        <ProductEditFullForm
          key={product.id}
          product={product}
          currentPrice={currentPrice}
          currentLink={currentLink}
          participations={productParticipations}
          companies={companies}
          availableServices={availableServices}
          onClose={onClose}
        />
      ) : (
        <ProductCreateModalForm
          companies={companies}
          availableServices={availableServices}
          onSuccess={onClose}
        />
      )}
    </Modal>
  );
}
