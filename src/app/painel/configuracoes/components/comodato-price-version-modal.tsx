'use client';

import { useActionState, useEffect, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { publishComodatoVersionAction } from '@/app/painel/configuracoes/actions/comodato-version-actions';
import type { ComodatoVersionDto, ParticipationDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { useComodatoPriceVersionState } from './use-comodato-price-version-state';
import { ComodatoPriceVersionControls } from './comodato-price-version-controls';
import { ComodatoPriceVersionTable } from './comodato-price-version-table';

function defaultEffectiveInput(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function ComodatoPriceVersionModal({
  isOpen,
  onClose,
  products,
  participations,
  currentVersion,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly products: readonly ProductDto[];
  readonly participations: readonly ParticipationDto[];
  readonly currentVersion?: ComodatoVersionDto | null;
}) {
  const [state, formAction, pending] = useActionState(publishComodatoVersionAction, initialFormState);
  const [effectiveFrom, setEffectiveFrom] = useState(defaultEffectiveInput);
  const draftState = useComodatoPriceVersionState(products, participations);

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => onClose(), 900);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="5xl"
      title={`Alterar Valores de Comodato${currentVersion ? ` (Atual: v${currentVersion.version})` : ''}`}
      description="Atualize os valores mensais (24x, 36x e 48x) para gerar uma nova versão vigente a partir da data registrada."
    >
      <form action={formAction} className="flex flex-col gap-4 text-xs">
        <input type="hidden" name="entriesJson" value={draftState.entriesJson} />

        <ComodatoPriceVersionControls
          query={draftState.query}
          effectiveFrom={effectiveFrom}
          onQueryChange={draftState.setQuery}
          onEffectiveFromChange={setEffectiveFrom}
        />

        <ComodatoPriceVersionTable
          products={draftState.filteredProducts}
          rows={draftState.rows}
          fixedRepassesByProduct={draftState.fixedRepassesByProduct}
          isRowChanged={draftState.isRowChanged}
          onUpdateCell={draftState.updateCell}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] pt-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
              {draftState.changedCount} produto(s) com alteração pendente nesta versão.
            </span>
            <FormFeedback ok={state.ok} message={state.message} />
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={pending || draftState.changedCount === 0}
              aria-busy={pending}
            >
              {pending ? 'Publicando Versão…' : 'Publicar Nova Versão'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
