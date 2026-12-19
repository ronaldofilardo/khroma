'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { CompanyCard } from './company-card';
import { CompanyCreateForm } from './company-create-form';
import { CompanyEditForm } from './company-edit-form';
import type { CompanyDto, LinkDto, ParticipationDto, ProductDto } from '@/app/painel/configuracoes/dto';

export function CompaniesSection({
  companies,
  products = [],
  links = [],
  participations = [],
}: {
  readonly companies: readonly CompanyDto[];
  readonly products?: readonly ProductDto[];
  readonly links?: readonly LinkDto[];
  readonly participations?: readonly ParticipationDto[];
}) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyDto | undefined>(undefined);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-[var(--space-5)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1 text-[var(--text-primary)]">
            Empresas Responsáveis (Fornecedor)
          </Heading>
          <Text tone="secondary">
            Sociedades e concessionárias do grupo que operam produtos, hardware e fornecimento.
          </Text>
        </div>
        <Button size="sm" onClick={() => setIsCreateModalOpen(true)}>
          + Nova Empresa (Fornecedor)
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {companies.length === 0 ? (
          <Text tone="muted">Nenhuma empresa responsável cadastrada ainda.</Text>
        ) : (
          companies.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              links={links}
              participations={participations}
              onEdit={(comp) => setEditingCompany(comp)}
            />
          ))
        )}
      </div>

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        size="2xl"
        title="Nova Empresa Responsável (Fornecedor)"
        description="Cadastre a concessionária e vincule opcionalmente os produtos que ela opera com seus respectivos repasses."
      >
        <CompanyCreateForm
          products={products}
          links={links}
          onSuccess={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      <Modal
        isOpen={editingCompany !== undefined}
        onClose={() => setEditingCompany(undefined)}
        size="2xl"
        title={`Editar Empresa Responsável: ${editingCompany?.name ?? ''}`}
        description="Altere dados cadastrais, ative ou inative a concessionária e gerencie os produtos vinculados a ela."
      >
        {editingCompany && (
          <CompanyEditForm
            company={editingCompany}
            products={products}
            links={links}
            participations={participations}
            onSuccess={() => setEditingCompany(undefined)}
            onClose={() => setEditingCompany(undefined)}
          />
        )}
      </Modal>
    </div>
  );
}
