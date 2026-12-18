'use client';

import { useActionState, useEffect, type FC } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import type { AccountCommercialTermsDto } from '@/app/painel/consumidores/margin-dto';
import { requestShipmentAction } from '@/app/painel/consumidores/equipment-asset-actions';
import { CommercialTermsLockNotice } from './CommercialTermsLockNotice';
import { ModalBase } from './ModalBase';
import { INPUT_CLASS } from '../constants';

interface RequestShipmentModalProps {
  readonly asset: AccountDto['items'][number] | null;
  readonly routing: { readonly targetName: string } | null;
  readonly dueDay?: number;
  readonly commercialTerms?: AccountCommercialTermsDto;
  readonly hasUnsavedTerms?: boolean;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export const RequestShipmentModal: FC<RequestShipmentModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <RequestShipmentModalContent {...props} />;
};

const RequestShipmentModalContent: FC<RequestShipmentModalProps> = ({
  asset, routing, dueDay = 10, commercialTerms, hasUnsavedTerms = false, isOpen, onClose,
}) => {
  const [state, formAction, pending] = useActionState(requestShipmentAction, initialFormState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  if (!asset) return null;

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="Solicitar remessa"
      description="O pedido fica vinculado a este ativo e o S/N é associado automaticamente ao chegar."
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="itemId" value={asset.id} />

        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5 text-xs">
          <span className="font-semibold text-[var(--text-primary)]">{asset.productLabel}</span>
          <p className="mt-1 text-[var(--text-secondary)]">
            Destino: <strong>{routing?.targetName ?? 'Gestor Distribuidor ou Suporte Central'}</strong>
          </p>
        </div>
        <CommercialTermsLockNotice dueDay={dueDay} commercialTerms={commercialTerms} hasUnsavedTerms={hasUnsavedTerms} />

        <div>
          <Label htmlFor={`ship-notes-${asset.id}`}>Observações (opcional)</Label>
          <textarea
            id={`ship-notes-${asset.id}`}
            name="notes"
            rows={3}
            disabled={pending}
            className={`${INPUT_CLASS} resize-none`}
            placeholder="Ex: instalação prevista para a portaria principal"
          />
        </div>

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending || hasUnsavedTerms} className="bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]">
            {pending ? 'Enviando…' : 'Solicitar 1 unidade'}
          </Button>
        </div>
      </form>
    </ModalBase>
  );
};
