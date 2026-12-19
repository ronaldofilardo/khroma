'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import type { ComodatoVersionDto } from '@/app/painel/configuracoes/dto';

function formatVersionDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function ProductsSectionHeader({
  currentComodatoVersion,
  onOpenComodatoModal,
  onOpenCreateProduct,
}: {
  readonly currentComodatoVersion?: ComodatoVersionDto | null;
  readonly onOpenComodatoModal: () => void;
  readonly onOpenCreateProduct: () => void;
}) {
  return (
    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Heading as="h2" variant="h3">
            Catálogo Unificado de Produtos, Equipamentos & Serviços
          </Heading>
          <span className="rounded-full bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            {currentComodatoVersion
              ? `Comodato v${currentComodatoVersion.version} · vigente desde ${formatVersionDate(currentComodatoVersion.effectiveFrom)}`
              : 'Comodato sem versão publicada'}
          </span>
        </div>
        <Text tone="secondary">
          Gestão centralizada de hardware, comodato versionado (24/36/48m), fornecedores Fornecedor e repasses absolutos.
        </Text>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={onOpenComodatoModal}>
          Alterar Comodato
        </Button>
        <Button size="sm" onClick={onOpenCreateProduct}>
          + Novo Produto / Serviço
        </Button>
      </div>
    </div>
  );
}
