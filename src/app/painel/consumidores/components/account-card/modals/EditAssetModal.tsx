'use client';

import type { FC } from 'react';
import { useActionState, useEffect } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { updateContractItemAction } from '@/app/painel/consumidores/contract-item-maintenance-actions';
import type { EditAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import { ModalBase } from './ModalBase';
import { StatusBadge } from '../StatusBadge';
import { INPUT_CLASS } from '../constants';

export const EditAssetModal: FC<EditAssetModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <EditAssetModalContent {...props} />;
};

const EditAssetModalContent: FC<EditAssetModalProps> = ({
  asset,
  isOpen,
  onClose,
}) => {
  const [state, formAction, pending] = useActionState(updateContractItemAction, initialFormState);

  useEffect(() => {
    if (state.ok) {
      onClose();
    }
  }, [state.ok, onClose]);

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="Editar Ativo / Serviço"
      description={asset ? `Ajuste os dados cadastrais de "${asset.description}".` : undefined}
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        {asset && (
          <>
            <input type="hidden" name="itemId" value={asset.id} />
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5 text-xs">
              <span className="text-[var(--text-secondary)] font-medium">Produto / Catálogo: </span>
              <span className="text-[var(--text-primary)] font-semibold">{asset.productLabel}</span>
              <div className="mt-1">
                <StatusBadge status={asset.status} activationStatus={asset.activationStatus} />
              </div>
            </div>

            <div>
              <Label htmlFor={`edit-desc-${asset.id}`}>Identificação / Local de Instalação</Label>
              <input
                id={`edit-desc-${asset.id}`}
                name="description"
                required
                defaultValue={asset.description}
                className={INPUT_CLASS}
                placeholder="Ex: Portaria Principal, Totem Entrada 1"
              />
              <FieldError message={state.fieldErrors?.['description']?.[0]} />
            </div>

            {asset.isHardware && (
              <div>
                <Label htmlFor={`edit-sn-${asset.id}`}>Número de Série (S/N)</Label>
                <input
                  id={`edit-sn-${asset.id}`}
                  name="serialNumber"
                  defaultValue={asset.serialNumber ?? ''}
                  className={`${INPUT_CLASS} font-mono`}
                  placeholder="Ex: SN-KR-12345678"
                />
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Obrigatório para equipamentos físicos com licença ativa.
                </p>
                <FieldError message={state.fieldErrors?.['serialNumber']?.[0]} />
              </div>
            )}

            <FormFeedback ok={state.ok} message={state.message} />

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border-default)]">
              <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
                Cancelar
              </Button>
              <Button type="submit" disabled={pending} className="bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]">
                {pending ? 'Salvando…' : 'Salvar Alterações'}
              </Button>
            </div>
          </>
        )}
      </form>
    </ModalBase>
  );
};